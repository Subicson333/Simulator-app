/**
 * Outlook Orientation Controller
 *
 * This controller handles HTTP requests for Outlook-based orientation scheduling.
 * It provides endpoints to:
 * - List upcoming orientation sessions with capacity
 * - Get scheduling status for specific hires
 * - Retry failed scheduling attempts
 * - Get capacity alerts for full/near-full sessions
 * - Manually trigger scheduling job
 * - Test Microsoft Graph authentication
 *
 * All endpoints return JSON responses with appropriate HTTP status codes.
 */
import { Request, Response } from 'express';
/**
 * Get upcoming orientation sessions with capacity information
 *
 * GET /api/outlook-orientation/sessions
 * Query params:
 *   - days (optional): Number of days to look ahead (default: 30)
 *
 * Response: Array of sessions with capacity data
 */
export declare function getOrientationSessions(req: Request, res: Response): Promise<void>;
/**
 * Get scheduling status for a specific hire
 *
 * GET /api/outlook-orientation/hires/:id
 *
 * Response: Scheduling records for the hire
 */
export declare function getHireSchedulingStatus(req: Request, res: Response): Promise<void>;
/**
 * Retry failed scheduling for a hire
 *
 * POST /api/outlook-orientation/retry/:id
 *
 * Response: New scheduling result
 */
export declare function retryScheduling(req: Request, res: Response): Promise<void>;
/**
 * Get capacity alerts for all orientation sessions
 *
 * GET /api/outlook-orientation/alerts
 *
 * Response: Array of sessions that are full or near capacity
 */
export declare function getCapacityAlerts(req: Request, res: Response): Promise<void>;
/**
 * Get scheduling statistics
 *
 * GET /api/outlook-orientation/stats
 *
 * Response: Database statistics and job status
 */
export declare function getStatistics(req: Request, res: Response): Promise<void>;
/**
 * Manually trigger the orientation scheduling job
 *
 * POST /api/outlook-orientation/job/run
 *
 * Response: Job execution results
 */
export declare function runSchedulingJob(req: Request, res: Response): Promise<void>;
/**
 * Test Microsoft Graph authentication
 *
 * GET /api/outlook-orientation/test-auth
 *
 * Response: Authentication test result
 */
export declare function testAuthentication(req: Request, res: Response): Promise<void>;
/**
 * Get upcoming scheduled orientations
 *
 * GET /api/outlook-orientation/upcoming
 * Query params:
 *   - days (optional): Number of days to look ahead (default: 30)
 *
 * Response: Array of upcoming orientation records
 */
export declare function getUpcomingOrientations(req: Request, res: Response): Promise<void>;
/**
 * Get all scheduling records (with optional filters)
 *
 * GET /api/outlook-orientation/records
 * Query params:
 *   - status (optional): Filter by status (pending|scheduled|failed|full)
 *
 * Response: Array of scheduling records
 */
export declare function getAllRecords(req: Request, res: Response): Promise<void>;
declare const _default: {
    getOrientationSessions: typeof getOrientationSessions;
    getHireSchedulingStatus: typeof getHireSchedulingStatus;
    retryScheduling: typeof retryScheduling;
    getCapacityAlerts: typeof getCapacityAlerts;
    getStatistics: typeof getStatistics;
    runSchedulingJob: typeof runSchedulingJob;
    testAuthentication: typeof testAuthentication;
    getUpcomingOrientations: typeof getUpcomingOrientations;
    getAllRecords: typeof getAllRecords;
};
export default _default;
//# sourceMappingURL=OutlookOrientationController.d.ts.map