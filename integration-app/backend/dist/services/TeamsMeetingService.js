"use strict";
/**
 * Microsoft Teams Meeting Service
 * Creates Teams meetings via Microsoft Graph API for orientation sessions
 * Uses candidate's location-specific timezone
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TeamsMeetingService = void 0;
const msal = __importStar(require("@azure/msal-node"));
const axios_1 = __importDefault(require("axios"));
const TimezoneService_1 = __importDefault(require("./TimezoneService"));
class TeamsMeetingService {
    /**
     * Initialize MSAL client with Azure AD credentials
     */
    static getClientApp() {
        if (!this.clientApp) {
            const tenantId = process.env.MS_GRAPH_TENANT_ID;
            const clientId = process.env.MS_GRAPH_CLIENT_ID;
            const clientSecret = process.env.MS_GRAPH_CLIENT_SECRET;
            if (!tenantId || !clientId || !clientSecret) {
                throw new Error("Azure AD credentials not configured. Set MS_GRAPH_TENANT_ID, MS_GRAPH_CLIENT_ID, MS_GRAPH_CLIENT_SECRET in .env");
            }
            const config = {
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
    static async getAccessToken() {
        try {
            const app = this.getClientApp();
            const result = await app.acquireTokenByClientCredential({
                scopes: ["https://graph.microsoft.com/.default"],
            });
            if (!result || !result.accessToken) {
                throw new Error("Failed to acquire access token");
            }
            return result.accessToken;
        }
        catch (error) {
            console.error("❌ Error acquiring token:", error.message);
            throw new Error(`Token acquisition failed: ${error.message}`);
        }
    }
    /**
     * Create Teams meeting for orientation
     * Meeting is scheduled at 10:00 AM in candidate's local timezone
     */
    static async createOrientationMeeting(request) {
        try {
            console.log(`\n📅 Creating Teams meeting for ${request.candidateName}...`);
            console.log(`   Location: ${request.candidateLocation}`);
            console.log(`   Start Date: ${request.startDate}`);
            // Get candidate's timezone based on location
            const timezone = await TimezoneService_1.default.getTimezoneFromLocation(request.candidateLocation);
            if (!timezone) {
                throw new Error(`Could not determine timezone for location: ${request.candidateLocation}`);
            }
            const timezoneInfo = TimezoneService_1.default.getTimezoneByLocation(request.candidateLocation);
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
            const response = await axios_1.default.post(`https://graph.microsoft.com/v1.0/users/${organizerEmail}/events`, eventPayload, {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "Content-Type": "application/json",
                },
            });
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
            }
            else {
                throw new Error(`Unexpected response status: ${response.status}`);
            }
        }
        catch (error) {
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
    static isConfigured() {
        return !!(process.env.MS_GRAPH_TENANT_ID &&
            process.env.MS_GRAPH_CLIENT_ID &&
            process.env.MS_GRAPH_CLIENT_SECRET &&
            process.env.PXOPS_CALENDAR_EMAIL);
    }
    /**
     * Get configuration status
     */
    static getConfigStatus() {
        const requiredVars = [
            "MS_GRAPH_TENANT_ID",
            "MS_GRAPH_CLIENT_ID",
            "MS_GRAPH_CLIENT_SECRET",
            "PXOPS_CALENDAR_EMAIL",
        ];
        const missingVars = [];
        if (!process.env.MS_GRAPH_TENANT_ID)
            missingVars.push("MS_GRAPH_TENANT_ID");
        if (!process.env.MS_GRAPH_CLIENT_ID)
            missingVars.push("MS_GRAPH_CLIENT_ID");
        if (!process.env.MS_GRAPH_CLIENT_SECRET)
            missingVars.push("MS_GRAPH_CLIENT_SECRET");
        if (!process.env.PXOPS_CALENDAR_EMAIL) {
            missingVars.push("PXOPS_CALENDAR_EMAIL");
        }
        return {
            configured: missingVars.length === 0,
            missingVars,
        };
    }
}
exports.TeamsMeetingService = TeamsMeetingService;
TeamsMeetingService.clientApp = null;
exports.default = TeamsMeetingService;
//# sourceMappingURL=TeamsMeetingService.js.map