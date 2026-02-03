"use strict";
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOrientationSessions = getOrientationSessions;
exports.getHireSchedulingStatus = getHireSchedulingStatus;
exports.retryScheduling = retryScheduling;
exports.getCapacityAlerts = getCapacityAlerts;
exports.getStatistics = getStatistics;
exports.runSchedulingJob = runSchedulingJob;
exports.testAuthentication = testAuthentication;
exports.getUpcomingOrientations = getUpcomingOrientations;
exports.getAllRecords = getAllRecords;
const OutlookOrientationScheduling_1 = __importDefault(require("../models/OutlookOrientationScheduling"));
const OutlookOrientationScheduler_1 = __importDefault(require("../services/OutlookOrientationScheduler"));
const OutlookOrientationScheduleJob_1 = __importDefault(require("../jobs/OutlookOrientationScheduleJob"));
const OutlookService_1 = __importDefault(require("../services/OutlookService"));
const msGraph_config_1 = require("../config/msGraph.config");
/**
 * Get upcoming orientation sessions with capacity information
 *
 * GET /api/outlook-orientation/sessions
 * Query params:
 *   - days (optional): Number of days to look ahead (default: 30)
 *
 * Response: Array of sessions with capacity data
 */
async function getOrientationSessions(req, res) {
    try {
        console.log('📅 GET /api/outlook-orientation/sessions');
        // Check if Microsoft Graph is configured
        if (!(0, msGraph_config_1.isMsGraphConfigured)()) {
            res.status(503).json({
                error: 'Microsoft Graph API is not configured',
                message: 'Please set MS_GRAPH_* environment variables to enable this feature'
            });
            return;
        }
        const daysAhead = parseInt(req.query.days) || 30;
        // Calculate date range
        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + daysAhead);
        console.log(`   Fetching sessions for next ${daysAhead} days`);
        // Get sessions from Outlook
        const sessions = await OutlookService_1.default.getOrientationSessions(startDate.toISOString(), endDate.toISOString());
        // Add capacity information to each session
        const sessionsWithCapacity = sessions.map(session => {
            const capacity = OutlookService_1.default.checkCapacity(session);
            return {
                id: session.id,
                subject: session.subject,
                startDate: session.start.dateTime,
                startTimeZone: session.start.timeZone,
                endDate: session.end.dateTime,
                endTimeZone: session.end.timeZone,
                location: session.location?.displayName,
                organizer: session.organizer.emailAddress,
                teamsLink: session.onlineMeeting?.joinUrl,
                capacity: {
                    current: capacity.currentAttendees,
                    max: capacity.maxCapacity,
                    available: capacity.availableSlots,
                    isFull: capacity.isFull,
                    isNearCapacity: capacity.isNearCapacity
                },
                attendeeCount: session.attendees?.length || 0
            };
        });
        console.log(`   ✅ Returning ${sessionsWithCapacity.length} session(s)`);
        res.json({
            success: true,
            count: sessionsWithCapacity.length,
            sessions: sessionsWithCapacity
        });
    }
    catch (error) {
        console.error('❌ Error fetching orientation sessions:', error.message);
        res.status(500).json({
            error: 'Failed to fetch orientation sessions',
            message: error.message
        });
    }
}
/**
 * Get scheduling status for a specific hire
 *
 * GET /api/outlook-orientation/hires/:id
 *
 * Response: Scheduling records for the hire
 */
async function getHireSchedulingStatus(req, res) {
    try {
        const { id } = req.params;
        console.log(`📋 GET /api/outlook-orientation/hires/${id}`);
        const records = OutlookOrientationScheduling_1.default.findByHireId(id);
        if (records.length === 0) {
            res.status(404).json({
                error: 'No scheduling records found for this hire',
                hireId: id
            });
            return;
        }
        // Sort by created_at descending (most recent first)
        const sortedRecords = records.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        console.log(`   ✅ Found ${records.length} record(s) for hire ${id}`);
        res.json({
            success: true,
            hireId: id,
            count: records.length,
            latestStatus: sortedRecords[0].status,
            records: sortedRecords
        });
    }
    catch (error) {
        console.error('❌ Error fetching hire scheduling status:', error.message);
        res.status(500).json({
            error: 'Failed to fetch hire scheduling status',
            message: error.message
        });
    }
}
/**
 * Retry failed scheduling for a hire
 *
 * POST /api/outlook-orientation/retry/:id
 *
 * Response: New scheduling result
 */
async function retryScheduling(req, res) {
    try {
        const { id } = req.params;
        console.log(`🔄 POST /api/outlook-orientation/retry/${id}`);
        // Check if Microsoft Graph is configured
        if (!(0, msGraph_config_1.isMsGraphConfigured)()) {
            res.status(503).json({
                error: 'Microsoft Graph API is not configured',
                message: 'Please set MS_GRAPH_* environment variables to enable this feature'
            });
            return;
        }
        // Check if hire has scheduling records
        const existingRecords = OutlookOrientationScheduling_1.default.findByHireId(id);
        if (existingRecords.length === 0) {
            res.status(404).json({
                error: 'No scheduling records found for this hire',
                hireId: id
            });
            return;
        }
        // Retry scheduling
        const result = await OutlookOrientationScheduler_1.default.retryScheduling(id);
        console.log(`   ${result.success ? '✅ Success' : '❌ Failed'}: ${result.hireName}`);
        res.json({
            success: result.success,
            result
        });
    }
    catch (error) {
        console.error('❌ Error retrying scheduling:', error.message);
        res.status(500).json({
            error: 'Failed to retry scheduling',
            message: error.message
        });
    }
}
/**
 * Get capacity alerts for all orientation sessions
 *
 * GET /api/outlook-orientation/alerts
 *
 * Response: Array of sessions that are full or near capacity
 */
async function getCapacityAlerts(req, res) {
    try {
        console.log('🚨 GET /api/outlook-orientation/alerts');
        // Check if Microsoft Graph is configured
        if (!(0, msGraph_config_1.isMsGraphConfigured)()) {
            res.status(503).json({
                error: 'Microsoft Graph API is not configured',
                message: 'Please set MS_GRAPH_* environment variables to enable this feature'
            });
            return;
        }
        const alerts = await OutlookOrientationScheduler_1.default.getCapacityAlerts();
        console.log(`   ✅ Found ${alerts.length} capacity alert(s)`);
        res.json({
            success: true,
            count: alerts.length,
            alerts
        });
    }
    catch (error) {
        console.error('❌ Error fetching capacity alerts:', error.message);
        res.status(500).json({
            error: 'Failed to fetch capacity alerts',
            message: error.message
        });
    }
}
/**
 * Get scheduling statistics
 *
 * GET /api/outlook-orientation/stats
 *
 * Response: Database statistics and job status
 */
async function getStatistics(req, res) {
    try {
        console.log('📊 GET /api/outlook-orientation/stats');
        const dbStats = OutlookOrientationScheduling_1.default.getStatistics();
        const lastJobRun = OutlookOrientationScheduleJob_1.default.getLastRunStats();
        const isJobRunning = OutlookOrientationScheduleJob_1.default.isJobRunning();
        res.json({
            success: true,
            configured: (0, msGraph_config_1.isMsGraphConfigured)(),
            config: {
                advanceDays: msGraph_config_1.msGraphConfig.orientationAdvanceDays,
                maxCapacity: msGraph_config_1.msGraphConfig.maxOrientationCapacity,
                calendarEmail: msGraph_config_1.msGraphConfig.pxOpsCalendarEmail
            },
            database: dbStats,
            job: {
                isRunning: isJobRunning,
                lastRun: lastJobRun
            }
        });
    }
    catch (error) {
        console.error('❌ Error fetching statistics:', error.message);
        res.status(500).json({
            error: 'Failed to fetch statistics',
            message: error.message
        });
    }
}
/**
 * Manually trigger the orientation scheduling job
 *
 * POST /api/outlook-orientation/job/run
 *
 * Response: Job execution results
 */
async function runSchedulingJob(req, res) {
    try {
        console.log('▶️ POST /api/outlook-orientation/job/run');
        // Check if Microsoft Graph is configured
        if (!(0, msGraph_config_1.isMsGraphConfigured)()) {
            res.status(503).json({
                error: 'Microsoft Graph API is not configured',
                message: 'Please set MS_GRAPH_* environment variables to enable this feature'
            });
            return;
        }
        // Check if job is already running
        if (OutlookOrientationScheduleJob_1.default.isJobRunning()) {
            res.status(409).json({
                error: 'Job is already running',
                message: 'Please wait for the current job to complete'
            });
            return;
        }
        console.log('   Starting job manually...');
        // Run job (this may take a while)
        const stats = await OutlookOrientationScheduleJob_1.default.runJob();
        console.log('   ✅ Job completed');
        res.json({
            success: true,
            message: 'Scheduling job completed',
            stats
        });
    }
    catch (error) {
        console.error('❌ Error running scheduling job:', error.message);
        res.status(500).json({
            error: 'Failed to run scheduling job',
            message: error.message
        });
    }
}
/**
 * Test Microsoft Graph authentication
 *
 * GET /api/outlook-orientation/test-auth
 *
 * Response: Authentication test result
 */
async function testAuthentication(req, res) {
    try {
        console.log('🧪 GET /api/outlook-orientation/test-auth');
        // Check if Microsoft Graph is configured
        if (!(0, msGraph_config_1.isMsGraphConfigured)()) {
            res.status(503).json({
                error: 'Microsoft Graph API is not configured',
                message: 'Please set MS_GRAPH_* environment variables to enable this feature'
            });
            return;
        }
        console.log('   Testing authentication...');
        const authSuccess = await OutlookService_1.default.testAuthentication();
        if (authSuccess) {
            console.log('   ✅ Authentication successful');
            res.json({
                success: true,
                message: 'Microsoft Graph authentication successful',
                config: {
                    tenantId: msGraph_config_1.msGraphConfig.tenantId,
                    clientId: msGraph_config_1.msGraphConfig.clientId,
                    calendarEmail: msGraph_config_1.msGraphConfig.pxOpsCalendarEmail
                }
            });
        }
        else {
            console.log('   ❌ Authentication failed');
            res.status(401).json({
                success: false,
                error: 'Microsoft Graph authentication failed',
                message: 'Please check your credentials and permissions'
            });
        }
    }
    catch (error) {
        console.error('❌ Error testing authentication:', error.message);
        res.status(500).json({
            error: 'Failed to test authentication',
            message: error.message
        });
    }
}
/**
 * Get upcoming scheduled orientations
 *
 * GET /api/outlook-orientation/upcoming
 * Query params:
 *   - days (optional): Number of days to look ahead (default: 30)
 *
 * Response: Array of upcoming orientation records
 */
async function getUpcomingOrientations(req, res) {
    try {
        console.log('📅 GET /api/outlook-orientation/upcoming');
        const daysAhead = parseInt(req.query.days) || 30;
        const upcoming = OutlookOrientationScheduling_1.default.getUpcoming(daysAhead);
        console.log(`   ✅ Found ${upcoming.length} upcoming orientation(s)`);
        res.json({
            success: true,
            count: upcoming.length,
            daysAhead,
            orientations: upcoming
        });
    }
    catch (error) {
        console.error('❌ Error fetching upcoming orientations:', error.message);
        res.status(500).json({
            error: 'Failed to fetch upcoming orientations',
            message: error.message
        });
    }
}
/**
 * Get all scheduling records (with optional filters)
 *
 * GET /api/outlook-orientation/records
 * Query params:
 *   - status (optional): Filter by status (pending|scheduled|failed|full)
 *
 * Response: Array of scheduling records
 */
async function getAllRecords(req, res) {
    try {
        console.log('📋 GET /api/outlook-orientation/records');
        const statusFilter = req.query.status;
        let records;
        if (statusFilter) {
            records = OutlookOrientationScheduling_1.default.findByStatus(statusFilter);
            console.log(`   Filter: status=${statusFilter}`);
        }
        else {
            records = OutlookOrientationScheduling_1.default.findAll();
        }
        console.log(`   ✅ Found ${records.length} record(s)`);
        res.json({
            success: true,
            count: records.length,
            records
        });
    }
    catch (error) {
        console.error('❌ Error fetching records:', error.message);
        res.status(500).json({
            error: 'Failed to fetch records',
            message: error.message
        });
    }
}
exports.default = {
    getOrientationSessions,
    getHireSchedulingStatus,
    retryScheduling,
    getCapacityAlerts,
    getStatistics,
    runSchedulingJob,
    testAuthentication,
    getUpcomingOrientations,
    getAllRecords
};
//# sourceMappingURL=OutlookOrientationController.js.map