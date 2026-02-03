/**
 * Outlook Service - Microsoft Graph API Integration
 * 
 * This service handles all interactions with Microsoft Graph API for:
 * - Authenticating with Azure AD using client credentials
 * - Reading orientation sessions from PX Ops Outlook calendar
 * - Adding new hires as attendees to orientation events
 * - Creating Microsoft Teams meeting links
 * - Checking session capacity and alerting when full
 * 
 * All methods include retry logic for transient failures.
 */

import { Client } from '@microsoft/microsoft-graph-client';
import { ClientSecretCredential } from '@azure/identity';
import { 
  msGraphConfig, 
  getMsGraphConfig, 
  isMsGraphConfigured,
  graphApiRetryConfig 
} from '../config/msGraph.config';

/**
 * Interface for orientation session data from Outlook calendar
 */
export interface OutlookOrientationSession {
  id: string;
  subject: string;
  start: {
    dateTime: string;
    timeZone: string;
  };
  end: {
    dateTime: string;
    timeZone: string;
  };
  location?: {
    displayName?: string;
  };
  attendees: Array<{
    emailAddress: {
      name?: string;
      address: string;
    };
    type: string;
    status?: {
      response: string;
      time: string;
    };
  }>;
  onlineMeeting?: {
    joinUrl: string;
  };
  organizer: {
    emailAddress: {
      name?: string;
      address: string;
    };
  };
  bodyPreview?: string;
}

/**
 * Interface for capacity check result
 */
export interface SessionCapacity {
  sessionId: string;
  currentAttendees: number;
  maxCapacity: number;
  availableSlots: number;
  isFull: boolean;
  isNearCapacity: boolean; // >80% full
}

/**
 * Outlook Service Class
 * 
 * Manages Microsoft Graph API operations for Outlook calendar integration
 */
export class OutlookService {
  private static graphClient: Client | null = null;
  private static credential: ClientSecretCredential | null = null;

  /**
   * Initialize Microsoft Graph client with authentication
   * 
   * Uses Azure AD client credentials flow to obtain access token.
   * Token is automatically refreshed by the credential provider.
   * 
   * @throws Error if Microsoft Graph configuration is missing or invalid
   */
  private static async initializeGraphClient(): Promise<Client> {
    if (this.graphClient) {
      return this.graphClient;
    }

    if (!isMsGraphConfigured()) {
      throw new Error(
        'Microsoft Graph API is not configured. Please set MS_GRAPH_* environment variables.'
      );
    }

    const config = getMsGraphConfig();

    console.log('🔐 Initializing Microsoft Graph authentication...');
    console.log(`   Tenant ID: ${config.tenantId}`);
    console.log(`   Client ID: ${config.clientId}`);
    console.log(`   Authority: ${config.authority}`);

    try {
      // Create Azure AD client credentials
      this.credential = new ClientSecretCredential(
        config.tenantId,
        config.clientId,
        config.clientSecret
      );

      // Initialize Graph client with token credential
      this.graphClient = Client.initWithMiddleware({
        authProvider: {
          getAccessToken: async () => {
            const tokenResponse = await this.credential!.getToken(config.scopes);
            return tokenResponse.token;
          }
        }
      });

      console.log('✅ Microsoft Graph client initialized successfully');
      return this.graphClient;
    } catch (error: any) {
      console.error('❌ Failed to initialize Microsoft Graph client:', error.message);
      throw new Error(`Microsoft Graph authentication failed: ${error.message}`);
    }
  }

  /**
   * Execute a function with retry logic
   * 
   * Implements exponential backoff for transient failures
   * 
   * @param fn Function to execute
   * @param operationName Name of operation for logging
   * @returns Result of the function
   */
  private static async withRetry<T>(
    fn: () => Promise<T>,
    operationName: string
  ): Promise<T> {
    let lastError: Error | null = null;
    let delay = graphApiRetryConfig.initialDelayMs;

    for (let attempt = 1; attempt <= graphApiRetryConfig.maxRetries; attempt++) {
      try {
        console.log(`🔄 ${operationName} (attempt ${attempt}/${graphApiRetryConfig.maxRetries})`);
        return await fn();
      } catch (error: any) {
        lastError = error;
        console.warn(`⚠️ ${operationName} failed (attempt ${attempt}):`, error.message);

        if (attempt < graphApiRetryConfig.maxRetries) {
          console.log(`   Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay = Math.min(delay * graphApiRetryConfig.backoffMultiplier, graphApiRetryConfig.maxDelayMs);
        }
      }
    }

    throw new Error(`${operationName} failed after ${graphApiRetryConfig.maxRetries} attempts: ${lastError?.message}`);
  }

  /**
   * Get orientation sessions from PX Ops Outlook calendar within a date range
   * 
   * Searches for calendar events that match orientation session criteria:
   * - Subject contains "Orientation" or "Onboarding"
   * - Within the specified date range
   * - Not cancelled
   * 
   * @param startDate Start of search window (ISO 8601 format)
   * @param endDate End of search window (ISO 8601 format)
   * @returns Array of orientation sessions
   */
  public static async getOrientationSessions(
    startDate: string,
    endDate: string
  ): Promise<OutlookOrientationSession[]> {
    return this.withRetry(async () => {
      const client = await this.initializeGraphClient();
      const config = getMsGraphConfig();

      console.log('📅 Fetching orientation sessions from Outlook calendar...');
      console.log(`   Calendar: ${config.pxOpsCalendarEmail}`);
      console.log(`   Date range: ${startDate} to ${endDate}`);

      try {
        // Build calendar query with filter
        const calendarId = config.orientationSessionsCalendarId === 'primary' 
          ? 'calendar' 
          : `calendars/${config.orientationSessionsCalendarId}`;

        // Query calendar events with filter
        const response = await client
          .api(`/users/${config.pxOpsCalendarEmail}/${calendarId}/events`)
          .filter(
            `start/dateTime ge '${startDate}' and ` +
            `end/dateTime le '${endDate}' and ` +
            `isCancelled eq false`
          )
          .select([
            'id',
            'subject',
            'start',
            'end',
            'location',
            'attendees',
            'onlineMeeting',
            'organizer',
            'bodyPreview'
          ])
          .orderby('start/dateTime')
          .top(50)
          .get();

        const events = response.value || [];

        // Filter for orientation-related events
        const orientationEvents = events.filter((event: any) => {
          const subject = event.subject?.toLowerCase() || '';
          return subject.includes('orientation') || subject.includes('onboarding');
        });

        console.log(`✅ Found ${orientationEvents.length} orientation sessions`);
        return orientationEvents;
      } catch (error: any) {
        console.error('❌ Failed to fetch orientation sessions:', error.message);
        if (error.statusCode) {
          console.error(`   Status code: ${error.statusCode}`);
        }
        throw error;
      }
    }, 'Get orientation sessions');
  }

  /**
   * Add a new hire as an attendee to an existing Outlook calendar event
   * 
   * Updates the event to include the new hire in the attendees list.
   * This will trigger Outlook to send a meeting invite to the new hire.
   * 
   * @param eventId Outlook event ID
   * @param attendeeEmail New hire's email address
   * @param attendeeName New hire's full name
   * @returns Updated event data
   */
  public static async addAttendeeToEvent(
    eventId: string,
    attendeeEmail: string,
    attendeeName: string
  ): Promise<OutlookOrientationSession> {
    return this.withRetry(async () => {
      const client = await this.initializeGraphClient();
      const config = getMsGraphConfig();

      console.log('👤 Adding attendee to orientation session...');
      console.log(`   Event ID: ${eventId}`);
      console.log(`   Attendee: ${attendeeName} <${attendeeEmail}>`);

      try {
        // First, get the current event
        const calendarId = config.orientationSessionsCalendarId === 'primary' 
          ? 'calendar' 
          : `calendars/${config.orientationSessionsCalendarId}`;

        const currentEvent = await client
          .api(`/users/${config.pxOpsCalendarEmail}/${calendarId}/events/${eventId}`)
          .get();

        // Check if attendee already exists
        const existingAttendees = currentEvent.attendees || [];
        const alreadyAdded = existingAttendees.some(
          (att: any) => att.emailAddress.address.toLowerCase() === attendeeEmail.toLowerCase()
        );

        if (alreadyAdded) {
          console.log('ℹ️ Attendee is already added to this event');
          return currentEvent;
        }

        // Add new attendee to the list
        const updatedAttendees = [
          ...existingAttendees,
          {
            emailAddress: {
              address: attendeeEmail,
              name: attendeeName
            },
            type: 'required'
          }
        ];

        // Update the event with new attendees list
        const updatedEvent = await client
          .api(`/users/${config.pxOpsCalendarEmail}/${calendarId}/events/${eventId}`)
          .patch({
            attendees: updatedAttendees
          });

        console.log('✅ Attendee added successfully');
        console.log(`   Total attendees: ${updatedAttendees.length}`);

        return updatedEvent;
      } catch (error: any) {
        console.error('❌ Failed to add attendee:', error.message);
        throw error;
      }
    }, 'Add attendee to event');
  }

  /**
   * Check the capacity of an orientation session
   * 
   * Counts the number of current attendees and compares against max capacity.
   * Excludes the organizer from the count.
   * 
   * @param session Orientation session to check
   * @returns Capacity information
   */
  public static checkCapacity(session: OutlookOrientationSession): SessionCapacity {
    const config = getMsGraphConfig();
    const maxCapacity = config.maxOrientationCapacity;

    // Count attendees (exclude organizer and declined responses)
    const attendees = session.attendees || [];
    const currentAttendees = attendees.filter((att: any) => {
      // Exclude organizer
      if (att.emailAddress.address === session.organizer.emailAddress.address) {
        return false;
      }
      // Exclude declined responses
      if (att.status?.response === 'declined') {
        return false;
      }
      return true;
    }).length;

    const availableSlots = Math.max(0, maxCapacity - currentAttendees);
    const isFull = currentAttendees >= maxCapacity;
    const isNearCapacity = currentAttendees >= (maxCapacity * 0.8);

    console.log(`📊 Session capacity check:`);
    console.log(`   Current: ${currentAttendees}/${maxCapacity}`);
    console.log(`   Available: ${availableSlots}`);
    console.log(`   Status: ${isFull ? 'FULL' : isNearCapacity ? 'NEAR CAPACITY' : 'AVAILABLE'}`);

    return {
      sessionId: session.id,
      currentAttendees,
      maxCapacity,
      availableSlots,
      isFull,
      isNearCapacity
    };
  }

  /**
   * Create or ensure Teams meeting link exists for an event
   * 
   * If the event doesn't have a Teams meeting link, creates one.
   * If it already has one, returns the existing link.
   * 
   * @param eventId Outlook event ID
   * @returns Teams meeting join URL
   */
  public static async createTeamsMeeting(eventId: string): Promise<string> {
    return this.withRetry(async () => {
      const client = await this.initializeGraphClient();
      const config = getMsGraphConfig();

      console.log('🎥 Checking Teams meeting for event...');
      console.log(`   Event ID: ${eventId}`);

      try {
        const calendarId = config.orientationSessionsCalendarId === 'primary' 
          ? 'calendar' 
          : `calendars/${config.orientationSessionsCalendarId}`;

        // Get current event
        const currentEvent = await client
          .api(`/users/${config.pxOpsCalendarEmail}/${calendarId}/events/${eventId}`)
          .select('id,onlineMeeting,isOnlineMeeting')
          .get();

        // Check if Teams meeting already exists
        if (currentEvent.onlineMeeting?.joinUrl) {
          console.log('✅ Teams meeting already exists');
          return currentEvent.onlineMeeting.joinUrl;
        }

        // Enable online meeting for this event
        const updatedEvent = await client
          .api(`/users/${config.pxOpsCalendarEmail}/${calendarId}/events/${eventId}`)
          .patch({
            isOnlineMeeting: true,
            onlineMeetingProvider: 'teamsForBusiness'
          });

        const joinUrl = updatedEvent.onlineMeeting?.joinUrl;

        if (!joinUrl) {
          throw new Error('Failed to create Teams meeting link');
        }

        console.log('✅ Teams meeting created successfully');
        return joinUrl;
      } catch (error: any) {
        console.error('❌ Failed to create Teams meeting:', error.message);
        throw error;
      }
    }, 'Create Teams meeting');
  }

  /**
   * Alert when a session reaches capacity
   * 
   * Logs capacity alert and returns alert data.
   * In production, this could send notifications to PX Ops team.
   * 
   * @param session Orientation session that is full
   * @param capacity Capacity information
   * @returns Alert message
   */
  public static alertCapacityFull(
    session: OutlookOrientationSession,
    capacity: SessionCapacity
  ): string {
    const alertMessage = 
      `🚨 ORIENTATION SESSION AT CAPACITY\n` +
      `   Session: ${session.subject}\n` +
      `   Date: ${new Date(session.start.dateTime).toLocaleString()}\n` +
      `   Attendees: ${capacity.currentAttendees}/${capacity.maxCapacity}\n` +
      `   Action: Please create additional session or increase capacity`;

    console.warn(alertMessage);

    // TODO: Send alert via email or Teams webhook to PX Ops
    // Example: await EmailService.sendAlert(alertMessage);

    return alertMessage;
  }

  /**
   * Test Microsoft Graph authentication
   * 
   * Attempts to authenticate and fetch user profile to verify credentials.
   * Useful for testing configuration.
   * 
   * @returns true if authentication succeeds
   */
  public static async testAuthentication(): Promise<boolean> {
    try {
      const client = await this.initializeGraphClient();
      const config = getMsGraphConfig();

      console.log('🧪 Testing Microsoft Graph authentication...');

      // Try to get user profile
      const user = await client
        .api(`/users/${config.pxOpsCalendarEmail}`)
        .select('displayName,mail,id')
        .get();

      console.log('✅ Authentication successful!');
      console.log(`   User: ${user.displayName}`);
      console.log(`   Email: ${user.mail}`);

      return true;
    } catch (error: any) {
      console.error('❌ Authentication test failed:', error.message);
      return false;
    }
  }
}

export default OutlookService;
