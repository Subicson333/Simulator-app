"use strict";
/**
 * Outlook Orientation Routes
 *
 * This file defines all API routes for the Outlook-based orientation scheduling feature.
 *
 * Routes:
 * - GET    /api/outlook-orientation/sessions          - List orientation sessions with capacity
 * - GET    /api/outlook-orientation/hires/:id         - Get scheduling status for a hire
 * - POST   /api/outlook-orientation/retry/:id         - Retry failed scheduling
 * - GET    /api/outlook-orientation/alerts            - Get capacity alerts
 * - GET    /api/outlook-orientation/stats             - Get statistics
 * - POST   /api/outlook-orientation/job/run           - Manually trigger scheduling job
 * - GET    /api/outlook-orientation/test-auth         - Test Microsoft Graph authentication
 * - GET    /api/outlook-orientation/upcoming          - Get upcoming orientations
 * - GET    /api/outlook-orientation/records           - Get all scheduling records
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
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const OutlookOrientationController = __importStar(require("../controllers/OutlookOrientationController"));
const router = (0, express_1.Router)();
/**
 * GET /api/outlook-orientation/sessions
 *
 * List upcoming orientation sessions from PX Ops Outlook calendar
 * with capacity information (current attendees, max capacity, availability).
 *
 * Query params:
 *   - days (optional): Number of days to look ahead (default: 30)
 *
 * Response: { success, count, sessions: [...] }
 */
router.get('/sessions', OutlookOrientationController.getOrientationSessions);
/**
 * GET /api/outlook-orientation/hires/:id
 *
 * Get orientation scheduling status and history for a specific hire.
 * Shows all scheduling attempts, current status, and any errors.
 *
 * Params:
 *   - id: Hire ID
 *
 * Response: { success, hireId, count, latestStatus, records: [...] }
 */
router.get('/hires/:id', OutlookOrientationController.getHireSchedulingStatus);
/**
 * POST /api/outlook-orientation/retry/:id
 *
 * Manually retry orientation scheduling for a hire that previously failed.
 * Useful for handling transient failures or after fixing configuration issues.
 *
 * Params:
 *   - id: Hire ID
 *
 * Response: { success, result: {...} }
 */
router.post('/retry/:id', OutlookOrientationController.retryScheduling);
/**
 * GET /api/outlook-orientation/alerts
 *
 * Get capacity alerts for orientation sessions that are full or near capacity.
 * PX Ops team can use this to identify when additional sessions are needed.
 *
 * Response: { success, count, alerts: [...] }
 */
router.get('/alerts', OutlookOrientationController.getCapacityAlerts);
/**
 * GET /api/outlook-orientation/stats
 *
 * Get comprehensive statistics about orientation scheduling:
 * - Database statistics (total, pending, scheduled, failed, success rate)
 * - Job status (last run, is running)
 * - Configuration status
 *
 * Response: { success, configured, config, database, job }
 */
router.get('/stats', OutlookOrientationController.getStatistics);
/**
 * POST /api/outlook-orientation/job/run
 *
 * Manually trigger the orientation scheduling job.
 * Normally runs automatically at 7:00 AM daily via cron.
 * Use this for testing or immediate processing of pending orientations.
 *
 * Response: { success, message, stats: {...} }
 */
router.post('/job/run', OutlookOrientationController.runSchedulingJob);
/**
 * GET /api/outlook-orientation/test-auth
 *
 * Test Microsoft Graph API authentication.
 * Verifies that credentials are valid and calendar access is working.
 * Use this during initial setup or troubleshooting.
 *
 * Response: { success, message, config }
 */
router.get('/test-auth', OutlookOrientationController.testAuthentication);
/**
 * GET /api/outlook-orientation/upcoming
 *
 * Get list of upcoming scheduled orientations.
 * Useful for dashboard views showing which hires have orientations scheduled.
 *
 * Query params:
 *   - days (optional): Number of days to look ahead (default: 30)
 *
 * Response: { success, count, daysAhead, orientations: [...] }
 */
router.get('/upcoming', OutlookOrientationController.getUpcomingOrientations);
/**
 * GET /api/outlook-orientation/records
 *
 * Get all scheduling records with optional filtering.
 * Admin endpoint for viewing complete scheduling history.
 *
 * Query params:
 *   - status (optional): Filter by status (pending|scheduled|failed|full)
 *
 * Response: { success, count, records: [...] }
 */
router.get('/records', OutlookOrientationController.getAllRecords);
exports.default = router;
//# sourceMappingURL=outlookOrientation.js.map