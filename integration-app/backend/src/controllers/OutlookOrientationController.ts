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
import OutlookOrientationSchedulingModel, { 
  OrientationSchedulingStatus 
} from '../models/OutlookOrientationScheduling';
import OutlookOrientationScheduler from '../services/OutlookOrientationScheduler';
import OutlookOrientationScheduleJob from '../jobs/OutlookOrientationScheduleJob';
import OutlookService from '../services/OutlookService';
import { isMsGraphConfigured, msGraphConfig } from '../config/msGraph.config';

/**
 * Get upcoming orientation sessions with capacity information
 * 
 * GET /api/outlook-orientation/sessions
 * Query params:
 *   - days (optional): Number of days to look ahead (default: 30)
 * 
 * Response: Array of sessions with capacity data
 */
export async function getOrientationSessions(req: Request, res: Response): Promise<void> {
  try {
    console.log('📅 GET /api/outlook-orientation/sessions');

    // Check if Microsoft Graph is configured
    if (!isMsGraphConfigured()) {
      res.status(503).json({
        error: 'Microsoft Graph API is not configured',
        message: 'Please set MS_GRAPH_* environment variables to enable this feature'
      });
      return;
    }

    const daysAhead = parseInt(req.query.days as string) || 30;

    // Calculate date range
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + daysAhead);

    console.log(`   Fetching sessions for next ${daysAhead} days`);

    // Get sessions from Outlook
    const sessions = await OutlookService.getOrientationSessions(
      startDate.toISOString(),
      endDate.toISOString()
    );

    // Add capacity information to each session
    const sessionsWithCapacity = sessions.map(session => {
      const capacity = OutlookService.checkCapacity(session);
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
  } catch (error: any) {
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
export async function getHireSchedulingStatus(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    console.log(`📋 GET /api/outlook-orientation/hires/${id}`);

    const records = OutlookOrientationSchedulingModel.findByHireId(id);

    if (records.length === 0) {
      res.status(404).json({
        error: 'No scheduling records found for this hire',
        hireId: id
      });
      return;
    }

    // Sort by created_at descending (most recent first)
    const sortedRecords = records.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    console.log(`   ✅ Found ${records.length} record(s) for hire ${id}`);

    res.json({
      success: true,
      hireId: id,
      count: records.length,
      latestStatus: sortedRecords[0].status,
      records: sortedRecords
    });
  } catch (error: any) {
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
export async function retryScheduling(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    console.log(`🔄 POST /api/outlook-orientation/retry/${id}`);

    // Check if Microsoft Graph is configured
    if (!isMsGraphConfigured()) {
      res.status(503).json({
        error: 'Microsoft Graph API is not configured',
        message: 'Please set MS_GRAPH_* environment variables to enable this feature'
      });
      return;
    }

    // Check if hire has scheduling records
    const existingRecords = OutlookOrientationSchedulingModel.findByHireId(id);
    if (existingRecords.length === 0) {
      res.status(404).json({
        error: 'No scheduling records found for this hire',
        hireId: id
      });
      return;
    }

    // Retry scheduling
    const result = await OutlookOrientationScheduler.retryScheduling(id);

    console.log(`   ${result.success ? '✅ Success' : '❌ Failed'}: ${result.hireName}`);

    res.json({
      success: result.success,
      result
    });
  } catch (error: any) {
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
export async function getCapacityAlerts(req: Request, res: Response): Promise<void> {
  try {
    console.log('🚨 GET /api/outlook-orientation/alerts');

    // Check if Microsoft Graph is configured
    if (!isMsGraphConfigured()) {
      res.status(503).json({
        error: 'Microsoft Graph API is not configured',
        message: 'Please set MS_GRAPH_* environment variables to enable this feature'
      });
      return;
    }

    const alerts = await OutlookOrientationScheduler.getCapacityAlerts();

    console.log(`   ✅ Found ${alerts.length} capacity alert(s)`);

    res.json({
      success: true,
      count: alerts.length,
      alerts
    });
  } catch (error: any) {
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
export async function getStatistics(req: Request, res: Response): Promise<void> {
  try {
    console.log('📊 GET /api/outlook-orientation/stats');

    const dbStats = OutlookOrientationSchedulingModel.getStatistics();
    const lastJobRun = OutlookOrientationScheduleJob.getLastRunStats();
    const isJobRunning = OutlookOrientationScheduleJob.isJobRunning();

    res.json({
      success: true,
      configured: isMsGraphConfigured(),
      config: {
        advanceDays: msGraphConfig.orientationAdvanceDays,
        maxCapacity: msGraphConfig.maxOrientationCapacity,
        calendarEmail: msGraphConfig.pxOpsCalendarEmail
      },
      database: dbStats,
      job: {
        isRunning: isJobRunning,
        lastRun: lastJobRun
      }
    });
  } catch (error: any) {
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
export async function runSchedulingJob(req: Request, res: Response): Promise<void> {
  try {
    console.log('▶️ POST /api/outlook-orientation/job/run');

    // Check if Microsoft Graph is configured
    if (!isMsGraphConfigured()) {
      res.status(503).json({
        error: 'Microsoft Graph API is not configured',
        message: 'Please set MS_GRAPH_* environment variables to enable this feature'
      });
      return;
    }

    // Check if job is already running
    if (OutlookOrientationScheduleJob.isJobRunning()) {
      res.status(409).json({
        error: 'Job is already running',
        message: 'Please wait for the current job to complete'
      });
      return;
    }

    console.log('   Starting job manually...');

    // Run job (this may take a while)
    const stats = await OutlookOrientationScheduleJob.runJob();

    console.log('   ✅ Job completed');

    res.json({
      success: true,
      message: 'Scheduling job completed',
      stats
    });
  } catch (error: any) {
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
export async function testAuthentication(req: Request, res: Response): Promise<void> {
  try {
    console.log('🧪 GET /api/outlook-orientation/test-auth');

    // Check if Microsoft Graph is configured
    if (!isMsGraphConfigured()) {
      res.status(503).json({
        error: 'Microsoft Graph API is not configured',
        message: 'Please set MS_GRAPH_* environment variables to enable this feature'
      });
      return;
    }

    console.log('   Testing authentication...');

    const authSuccess = await OutlookService.testAuthentication();

    if (authSuccess) {
      console.log('   ✅ Authentication successful');
      res.json({
        success: true,
        message: 'Microsoft Graph authentication successful',
        config: {
          tenantId: msGraphConfig.tenantId,
          clientId: msGraphConfig.clientId,
          calendarEmail: msGraphConfig.pxOpsCalendarEmail
        }
      });
    } else {
      console.log('   ❌ Authentication failed');
      res.status(401).json({
        success: false,
        error: 'Microsoft Graph authentication failed',
        message: 'Please check your credentials and permissions'
      });
    }
  } catch (error: any) {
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
export async function getUpcomingOrientations(req: Request, res: Response): Promise<void> {
  try {
    console.log('📅 GET /api/outlook-orientation/upcoming');

    const daysAhead = parseInt(req.query.days as string) || 30;
    const upcoming = OutlookOrientationSchedulingModel.getUpcoming(daysAhead);

    console.log(`   ✅ Found ${upcoming.length} upcoming orientation(s)`);

    res.json({
      success: true,
      count: upcoming.length,
      daysAhead,
      orientations: upcoming
    });
  } catch (error: any) {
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
export async function getAllRecords(req: Request, res: Response): Promise<void> {
  try {
    console.log('📋 GET /api/outlook-orientation/records');

    const statusFilter = req.query.status as string;

    let records;
    if (statusFilter) {
      records = OutlookOrientationSchedulingModel.findByStatus(
        statusFilter as OrientationSchedulingStatus
      );
      console.log(`   Filter: status=${statusFilter}`);
    } else {
      records = OutlookOrientationSchedulingModel.findAll();
    }

    console.log(`   ✅ Found ${records.length} record(s)`);

    res.json({
      success: true,
      count: records.length,
      records
    });
  } catch (error: any) {
    console.error('❌ Error fetching records:', error.message);
    res.status(500).json({
      error: 'Failed to fetch records',
      message: error.message
    });
  }
}

export default {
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
