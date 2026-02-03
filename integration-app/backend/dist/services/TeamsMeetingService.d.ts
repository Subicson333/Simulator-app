/**
 * Microsoft Teams Meeting Service
 * Creates Teams meetings via Microsoft Graph API for orientation sessions
 * Uses candidate's location-specific timezone
 */
export interface TeamsMeetingRequest {
    candidateId: string;
    candidateName: string;
    candidateEmail: string;
    candidateLocation: string;
    startDate: string;
    meetingDuration?: number;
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
export declare class TeamsMeetingService {
    private static clientApp;
    /**
     * Initialize MSAL client with Azure AD credentials
     */
    private static getClientApp;
    /**
     * Get Microsoft Graph API access token
     */
    private static getAccessToken;
    /**
     * Create Teams meeting for orientation
     * Meeting is scheduled at 10:00 AM in candidate's local timezone
     */
    static createOrientationMeeting(request: TeamsMeetingRequest): Promise<TeamsMeetingResponse>;
    /**
     * Check if Teams integration is configured
     */
    static isConfigured(): boolean;
    /**
     * Get configuration status
     */
    static getConfigStatus(): {
        configured: boolean;
        missingVars: string[];
    };
}
export default TeamsMeetingService;
//# sourceMappingURL=TeamsMeetingService.d.ts.map