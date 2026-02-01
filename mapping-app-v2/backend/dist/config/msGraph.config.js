"use strict";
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.orientationSearchWindow = exports.graphApiRetryConfig = exports.msGraphConfig = void 0;
exports.isMsGraphConfigured = isMsGraphConfigured;
exports.getMsGraphConfig = getMsGraphConfig;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
/**
 * Validates that all required Microsoft Graph configuration is present
 * @throws Error if any required configuration is missing
 */
function validateMsGraphConfig() {
    const required = [
        'MS_GRAPH_TENANT_ID',
        'MS_GRAPH_CLIENT_ID',
        'MS_GRAPH_CLIENT_SECRET',
        'PXOPS_CALENDAR_EMAIL'
    ];
    const missing = required.filter(key => !process.env[key]);
    if (missing.length > 0) {
        throw new Error(`Missing required Microsoft Graph configuration: ${missing.join(', ')}. ` +
            'Please set these environment variables in your .env file.');
    }
}
/**
 * Microsoft Graph API Configuration Object
 *
 * This configuration is loaded from environment variables and provides
 * all necessary settings for Microsoft Graph API authentication and operations.
 */
exports.msGraphConfig = {
    // Azure AD tenant ID
    tenantId: process.env.MS_GRAPH_TENANT_ID || '',
    // Azure AD application (client) ID
    clientId: process.env.MS_GRAPH_CLIENT_ID || '',
    // Azure AD application client secret
    clientSecret: process.env.MS_GRAPH_CLIENT_SECRET || '',
    // PX Ops team calendar email address
    pxOpsCalendarEmail: process.env.PXOPS_CALENDAR_EMAIL || '',
    // Specific calendar ID for orientation sessions (optional, defaults to primary calendar)
    orientationSessionsCalendarId: process.env.ORIENTATION_SESSIONS_CALENDAR_ID || 'primary',
    // Number of days before start date to schedule orientation (default: 7 days)
    orientationAdvanceDays: parseInt(process.env.ORIENTATION_ADVANCE_DAYS || '7', 10),
    // Maximum number of attendees per orientation session (default: 15)
    maxOrientationCapacity: parseInt(process.env.MAX_ORIENTATION_CAPACITY || '15', 10),
    // Azure AD authority URL for authentication
    authority: `https://login.microsoftonline.com/${process.env.MS_GRAPH_TENANT_ID}`,
    // Required OAuth scopes for Microsoft Graph API
    // Using /.default for client credentials flow (application permissions)
    scopes: ['https://graph.microsoft.com/.default'],
    // Microsoft Graph API base endpoint
    graphApiEndpoint: 'https://graph.microsoft.com/v1.0'
};
/**
 * Check if Microsoft Graph integration is properly configured
 * @returns boolean indicating if all required config is present
 */
function isMsGraphConfigured() {
    try {
        validateMsGraphConfig();
        return !!(exports.msGraphConfig.tenantId &&
            exports.msGraphConfig.clientId &&
            exports.msGraphConfig.clientSecret &&
            exports.msGraphConfig.pxOpsCalendarEmail);
    }
    catch (error) {
        return false;
    }
}
/**
 * Get Microsoft Graph configuration with validation
 * @returns MsGraphConfig object
 * @throws Error if configuration is invalid or missing
 */
function getMsGraphConfig() {
    validateMsGraphConfig();
    return exports.msGraphConfig;
}
/**
 * Retry configuration for Microsoft Graph API calls
 *
 * All Graph API calls should use these retry settings to handle
 * transient failures and rate limiting.
 */
exports.graphApiRetryConfig = {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 10000,
    backoffMultiplier: 2
};
/**
 * Calendar event search window
 *
 * When searching for orientation sessions, look within this time window
 * relative to the calculated orientation date.
 */
exports.orientationSearchWindow = {
    daysBeforeOrientation: 0,
    daysAfterOrientation: 7 // Look up to 7 days after the ideal orientation date
};
exports.default = exports.msGraphConfig;
//# sourceMappingURL=msGraph.config.js.map