/**
 * Microsoft Graph API Configuration
 *
 * This configuration file manages Microsoft Graph API settings for Outlook calendar integration.
 * It uses client credentials flow (application permissions) to access shared calendars.
 *
 * Required Azure AD App Permissions:
 * - Calendars.ReadWrite.Shared
 * - Calendars.Read.Shared
 * - User.Read.All
 * - OnlineMeetings.ReadWrite
 *
 * Permission Type: Application Permissions (not Delegated)
 * Auth Flow: Client Credentials (OAuth 2.0)
 */
export interface MsGraphConfig {
    tenantId: string;
    clientId: string;
    clientSecret: string;
    pxOpsCalendarEmail: string;
    orientationSessionsCalendarId: string;
    orientationAdvanceDays: number;
    maxOrientationCapacity: number;
    authority: string;
    scopes: string[];
    graphApiEndpoint: string;
}
/**
 * Microsoft Graph API Configuration Object
 *
 * This configuration is loaded from environment variables and provides
 * all necessary settings for Microsoft Graph API authentication and operations.
 */
export declare const msGraphConfig: MsGraphConfig;
/**
 * Check if Microsoft Graph integration is properly configured
 * @returns boolean indicating if all required config is present
 */
export declare function isMsGraphConfigured(): boolean;
/**
 * Get Microsoft Graph configuration with validation
 * @returns MsGraphConfig object
 * @throws Error if configuration is invalid or missing
 */
export declare function getMsGraphConfig(): MsGraphConfig;
/**
 * Retry configuration for Microsoft Graph API calls
 *
 * All Graph API calls should use these retry settings to handle
 * transient failures and rate limiting.
 */
export declare const graphApiRetryConfig: {
    maxRetries: number;
    initialDelayMs: number;
    maxDelayMs: number;
    backoffMultiplier: number;
};
/**
 * Calendar event search window
 *
 * When searching for orientation sessions, look within this time window
 * relative to the calculated orientation date.
 */
export declare const orientationSearchWindow: {
    daysBeforeOrientation: number;
    daysAfterOrientation: number;
};
export default msGraphConfig;
//# sourceMappingURL=msGraph.config.d.ts.map