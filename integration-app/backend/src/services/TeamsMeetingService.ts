/**
 * Microsoft Teams Meeting Service
 * Creates Teams meetings via Microsoft Graph API for orientation sessions
 * Uses candidate's location-specific timezone
 */

import * as msal from "@azure/msal-node";
import axios from "axios";
import TimezoneService from "./TimezoneService";

export interface TeamsMeetingRequest {
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidateLocation: string;
  startDate: string; // ISO date string
  meetingDuration?: number; // minutes, default 60
}

export interface TeamsMeetingResponse {
  success: boolean;
  teamsLink?: string;
  meetingId?: string;
  timezone?: string;
  error?: string;
  meetingDetails?: {
    subject: string;
    startDateTime: string;
    endDateTime: string;
    timezone: string;
  };
}

export class TeamsMeetingService {
  private static clientApp: msal.ConfidentialClientApplication | null = null;

  /**
   * Initialize MSAL client with Azure AD credentials
   */
  private static getClientApp(): msal.ConfidentialClientApplication {
    if (!this.clientApp) {
      const tenantId = process.env.MS_GRAPH_TENANT_ID;
      const clientId = process.env.MS_GRAPH_CLIENT_ID;
      const clientSecret = process.env.MS_GRAPH_CLIENT_SECRET;

      if (!tenantId || !clientId || !clientSecret) {
        throw new Error(
          "Azure AD credentials not configured. Set MS_GRAPH_TENANT_ID, MS_GRAPH_CLIENT_ID, MS_GRAPH_CLIENT_SECRET in .env"
        );
      }

      const config: msal.Configuration = {
        auth: {
          clientId,
          authority: `https://login.microsoftonline.com/${tenantId}`,
          clientSecret,
        },
      };

      this.clientApp = new msal.ConfidentialClientApplication(config);
    }

    return this.clientApp;
  }

  /**
   * Get Microsoft Graph API access token
   */
  private static async getAccessToken(): Promise<string> {
    try {
      const app = this.getClientApp();
      const result = await app.acquireTokenByClientCredential({
        scopes: ["https://graph.microsoft.com/.default"],
      });

      if (!result || !result.accessToken) {
        throw new Error("Failed to acquire access token");
      }

      return result.accessToken;
    } catch (error: any) {
      console.error("❌ Error acquiring token:", error.message);
      throw new Error(`Token acquisition failed: ${error.message}`);
    }
  }

  /**
   * Create Teams meeting for orientation
   * Meeting is scheduled at 10:00 AM in candidate's local timezone
   */
  static async createOrientationMeeting(
    request: TeamsMeetingRequest
  ): Promise<TeamsMeetingResponse> {
    try {
      console.log(`\n📅 Creating Teams meeting for ${request.candidateName}...`);
      console.log(`   Location: ${request.candidateLocation}`);
      console.log(`   Start Date: ${request.startDate}`);

      // Get candidate's timezone based on location
      const timezone = await TimezoneService.getTimezoneFromLocation(request.candidateLocation);
      if (!timezone) {
        throw new Error(`Could not determine timezone for location: ${request.candidateLocation}`);
      }
      
      const timezoneInfo = TimezoneService.getTimezoneByLocation(request.candidateLocation);
      const utcOffset = timezoneInfo?.utcOffset || "UTC";

      console.log(`   Timezone: ${timezone} (${utcOffset})`);

      // Parse start date and set meeting time to 10:00 AM in candidate's timezone
      const startDate = new Date(request.startDate);
      
      // Create meeting start time (10:00 AM on start date)
      const meetingStart = new Date(startDate);
      meetingStart.setHours(10, 0, 0, 0);
      
      // Create meeting end time (default 1 hour later)
      const meetingDuration = request.meetingDuration || 60;
      const meetingEnd = new Date(meetingStart);
      meetingEnd.setMinutes(meetingEnd.getMinutes() + meetingDuration);

      // Format for Graph API (ISO 8601 without timezone suffix)
      const startDateTime = meetingStart.toISOString().slice(0, -1);
      const endDateTime = meetingEnd.toISOString().slice(0, -1);

      // Get access token
      const accessToken = await this.getAccessToken();

      // Get organizer email from env
      const organizerEmail = process.env.PXOPS_CALENDAR_EMAIL;
      if (!organizerEmail) {
        throw new Error("PXOPS_CALENDAR_EMAIL not configured");
      }

      // Build event payload
      const eventPayload = {
        subject: `Orientation Meeting - ${request.candidateName}`,
        body: {
          contentType: "HTML",
          content: `
            <h2>Welcome Aboard!</h2>
            <p>Dear ${request.candidateName},</p>
            <p>We're excited to have you join us for your onboarding orientation.</p>
            <br>
            <p><strong>Location:</strong> ${request.candidateLocation}</p>
            <p><strong>Timezone:</strong> ${timezone}</p>
            <br>
            <p>Please join the meeting using the Teams link above.</p>
            <p>Looking forward to seeing you!</p>
          `,
        },
        start: {
          dateTime: startDateTime,
          timeZone: timezone,
        },
        end: {
          dateTime: endDateTime,
          timeZone: timezone,
        },
        attendees: [
          {
            emailAddress: {
              address: request.candidateEmail,
              name: request.candidateName,
            },
            type: "required",
          },
        ],
        isOnlineMeeting: true,
        onlineMeetingProvider: "teamsForBusiness",
        location: {
          displayName: `Virtual - ${request.candidateLocation}`,
          locationType: "default",
        },
      };

      // Call Microsoft Graph API
      const response = await axios.post(
        `https://graph.microsoft.com/v1.0/users/${organizerEmail}/events`,
        eventPayload,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.status === 201 && response.data) {
        const eventData = response.data;
        const teamsLink = eventData.onlineMeeting?.joinUrl || "";

        console.log(`✅ Teams meeting created successfully`);
        console.log(`   Meeting ID: ${eventData.id}`);
        console.log(`   Teams Link: ${teamsLink}`);

        return {
          success: true,
          teamsLink,
          meetingId: eventData.id,
          timezone,
          meetingDetails: {
            subject: eventPayload.subject,
            startDateTime: startDateTime,
            endDateTime: endDateTime,
            timezone,
          },
        };
      } else {
        throw new Error(`Unexpected response status: ${response.status}`);
      }
    } catch (error: any) {
      console.error(`❌ Failed to create Teams meeting:`, error.message);
      
      if (error.response) {
        console.error(`   Status: ${error.response.status}`);
        console.error(`   Error: ${JSON.stringify(error.response.data, null, 2)}`);
      }

      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Check if Teams integration is configured
   */
  static isConfigured(): boolean {
    return !!(
      process.env.MS_GRAPH_TENANT_ID &&
      process.env.MS_GRAPH_CLIENT_ID &&
      process.env.MS_GRAPH_CLIENT_SECRET &&
      process.env.PXOPS_CALENDAR_EMAIL
    );
  }

  /**
   * Get configuration status
   */
  static getConfigStatus(): {
    configured: boolean;
    missingVars: string[];
  } {
    const requiredVars = [
      "MS_GRAPH_TENANT_ID",
      "MS_GRAPH_CLIENT_ID",
      "MS_GRAPH_CLIENT_SECRET",
      "PXOPS_CALENDAR_EMAIL",
    ];

    const missingVars: string[] = [];

    if (!process.env.MS_GRAPH_TENANT_ID) missingVars.push("MS_GRAPH_TENANT_ID");
    if (!process.env.MS_GRAPH_CLIENT_ID) missingVars.push("MS_GRAPH_CLIENT_ID");
    if (!process.env.MS_GRAPH_CLIENT_SECRET) missingVars.push("MS_GRAPH_CLIENT_SECRET");
    if (!process.env.PXOPS_CALENDAR_EMAIL) {
      missingVars.push("PXOPS_CALENDAR_EMAIL");
    }

    return {
      configured: missingVars.length === 0,
      missingVars,
    };
  }
}

export default TeamsMeetingService;
