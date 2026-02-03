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
    isNearCapacity: boolean;
}
/**
 * Outlook Service Class
 *
 * Manages Microsoft Graph API operations for Outlook calendar integration
 */
export declare class OutlookService {
    private static graphClient;
    private static credential;
    /**
     * Initialize Microsoft Graph client with authentication
     *
     * Uses Azure AD client credentials flow to obtain access token.
     * Token is automatically refreshed by the credential provider.
     *
     * @throws Error if Microsoft Graph configuration is missing or invalid
     */
    private static initializeGraphClient;
    /**
     * Execute a function with retry logic
     *
     * Implements exponential backoff for transient failures
     *
     * @param fn Function to execute
     * @param operationName Name of operation for logging
     * @returns Result of the function
     */
    private static withRetry;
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
    static getOrientationSessions(startDate: string, endDate: string): Promise<OutlookOrientationSession[]>;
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
    static addAttendeeToEvent(eventId: string, attendeeEmail: string, attendeeName: string): Promise<OutlookOrientationSession>;
    /**
     * Check the capacity of an orientation session
     *
     * Counts the number of current attendees and compares against max capacity.
     * Excludes the organizer from the count.
     *
     * @param session Orientation session to check
     * @returns Capacity information
     */
    static checkCapacity(session: OutlookOrientationSession): SessionCapacity;
    /**
     * Create or ensure Teams meeting link exists for an event
     *
     * If the event doesn't have a Teams meeting link, creates one.
     * If it already has one, returns the existing link.
     *
     * @param eventId Outlook event ID
     * @returns Teams meeting join URL
     */
    static createTeamsMeeting(eventId: string): Promise<string>;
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
    static alertCapacityFull(session: OutlookOrientationSession, capacity: SessionCapacity): string;
    /**
     * Test Microsoft Graph authentication
     *
     * Attempts to authenticate and fetch user profile to verify credentials.
     * Useful for testing configuration.
     *
     * @returns true if authentication succeeds
     */
    static testAuthentication(): Promise<boolean>;
}
export default OutlookService;
//# sourceMappingURL=OutlookService.d.ts.map