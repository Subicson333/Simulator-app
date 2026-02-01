/**
 * Outlook Orientation Schedule Job
 * 
 * This cron job runs daily to process pending orientation scheduling.
 * It queries for hires whose orientation date is today or past and schedules them
 * to available Outlook calendar orientation sessions.
 * 
 * Schedule: Daily at 7:00 AM server time
 * Cron expression: '0 7 * * *'
 * 
 * Job workflow:
 * 1. Query OutlookOrientationScheduling for records with status='pending' and schedule_trigger_date <= today
 * 2. For each pending hire:
 *    a. Call OutlookOrientationScheduler.scheduleOrientation()
 *    b. Update status to 'scheduled' or 'failed'
 * 3. Retry failed records (up to 3 attempts)
 * 4. Log summary of scheduling results
 * 5. Clean up old records (>90 days)
 * 
 * This job runs independently and does not block the main application.
 */

import * as cron from 'node-cron';
import OutlookOrientationSchedulingModel, { 
  OrientationSchedulingStatus 
} from '../models/OutlookOrientationScheduling';
import OutlookOrientationScheduler, { NewHireData } from '../services/OutlookOrientationScheduler';
import { isMsGraphConfigured } from '../config/msGraph.config';

/**
 * Job statistics interface
 */
interface JobRunStatistics {
  runDate: string;
  startTime: string;
  endTime: string;
  durationMs: number;
  totalProcessed: number;
  successful: number;
  failed: number;
  errors: string[];
}

/**
 * Outlook Orientation Schedule Job Class
 * 
 * Manages the cron job for automated orientation scheduling
 */
export class OutlookOrientationScheduleJob {
  private static cronJob: cron.ScheduledTask | null = null;
  private static isRunning: boolean = false;
  private static lastRunStats: JobRunStatistics | null = null;

  /**
   * Start the cron job
   * 
   * Runs daily at 7:00 AM
   * Use timezone option if needed: { timezone: 'America/New_York' }
   */
  public static start(): void {
    if (this.cronJob) {
      console.log('⚠️ Outlook orientation schedule job is already running');
      return;
    }

    // Check if Microsoft Graph is configured
    if (!isMsGraphConfigured()) {
      console.log('⚠️ Microsoft Graph not configured. Outlook orientation schedule job will not start.');
      console.log('   Set MS_GRAPH_* environment variables to enable this feature.');
      return;
    }

    console.log('🚀 Starting Outlook orientation schedule job...');
    console.log('   Schedule: Daily at 7:00 AM');
    console.log('   Cron: 0 7 * * *');

    // Create cron job: runs at 7:00 AM every day
    this.cronJob = cron.schedule('0 7 * * *', async () => {
      await this.runJob();
    });

    console.log('✅ Outlook orientation schedule job started successfully');
  }

  /**
   * Stop the cron job
   */
  public static stop(): void {
    if (this.cronJob) {
      this.cronJob.stop();
      this.cronJob = null;
      console.log('🛑 Outlook orientation schedule job stopped');
    }
  }

  /**
   * Run the job manually (for testing or immediate execution)
   * 
   * @returns Job statistics
   */
  public static async runJob(): Promise<JobRunStatistics> {
    if (this.isRunning) {
      console.log('⚠️ Job is already running, skipping this execution');
      return this.lastRunStats || this.createEmptyStats();
    }

    this.isRunning = true;
    const startTime = new Date();
    const stats: JobRunStatistics = {
      runDate: startTime.toISOString().split('T')[0],
      startTime: startTime.toISOString(),
      endTime: '',
      durationMs: 0,
      totalProcessed: 0,
      successful: 0,
      failed: 0,
      errors: []
    };

    console.log('\n═══════════════════════════════════════════════════════');
    console.log('🔄 Outlook Orientation Schedule Job - Starting');
    console.log(`   Run time: ${startTime.toLocaleString()}`);
    console.log('═══════════════════════════════════════════════════════\n');

    try {
      // Check if Microsoft Graph is configured
      if (!isMsGraphConfigured()) {
        const error = 'Microsoft Graph not configured - job cannot run';
        console.error(`❌ ${error}`);
        stats.errors.push(error);
        return this.finalizeStats(stats, startTime);
      }

      // Step 1: Find pending orientations for today
      console.log('📋 Step 1: Finding pending orientations...');
      const pendingRecords = OutlookOrientationSchedulingModel.findPendingForToday();
      console.log(`   Found ${pendingRecords.length} pending orientation(s) to schedule`);

      if (pendingRecords.length === 0) {
        console.log('   ✓ No pending orientations today');
      }

      // Step 2: Process each pending hire
      for (const record of pendingRecords) {
        stats.totalProcessed++;
        
        console.log(`\n📝 Processing hire ${stats.totalProcessed}/${pendingRecords.length}:`);
        console.log(`   Hire: ${record.hire_name}`);
        console.log(`   Email: ${record.hire_email}`);
        console.log(`   Start Date: ${record.start_date}`);
        console.log(`   Orientation Date: ${record.orientation_date}`);

        try {
          // Reconstruct hire data
          const newHire: NewHireData = {
            id: record.hire_id,
            firstName: record.hire_name.split(' ')[0],
            lastName: record.hire_name.split(' ').slice(1).join(' '),
            email: record.hire_email,
            startDate: record.start_date
          };

          // Schedule orientation
          const result = await OutlookOrientationScheduler.scheduleOrientation(newHire);

          if (result.success) {
            // Update record status to scheduled
            OutlookOrientationSchedulingModel.updateStatus(
              record.id,
              OrientationSchedulingStatus.SCHEDULED,
              {
                outlook_event_id: result.eventId,
                orientation_session_id: result.sessionId,
                teams_meeting_link: result.teamsLink,
                capacity_at_scheduling: result.capacity ? {
                  current: result.capacity.currentAttendees,
                  max: result.capacity.maxCapacity,
                  available: result.capacity.availableSlots
                } : undefined
              }
            );

            stats.successful++;
            console.log(`   ✅ Successfully scheduled to session ${result.sessionId}`);
          } else {
            // Update record status to failed
            const status = result.error?.includes('capacity') 
              ? OrientationSchedulingStatus.FULL 
              : OrientationSchedulingStatus.FAILED;

            OutlookOrientationSchedulingModel.updateStatus(
              record.id,
              status,
              {
                error_message: result.error
              }
            );

            OutlookOrientationSchedulingModel.incrementRetryCount(record.id);

            stats.failed++;
            stats.errors.push(`${record.hire_name}: ${result.error}`);
            console.error(`   ❌ Scheduling failed: ${result.error}`);
          }
        } catch (error: any) {
          // Handle unexpected errors
          OutlookOrientationSchedulingModel.updateStatus(
            record.id,
            OrientationSchedulingStatus.FAILED,
            {
              error_message: error.message
            }
          );

          OutlookOrientationSchedulingModel.incrementRetryCount(record.id);

          stats.failed++;
          stats.errors.push(`${record.hire_name}: ${error.message}`);
          console.error(`   ❌ Unexpected error: ${error.message}`);
        }
      }

      // Step 3: Retry previously failed records (up to 3 attempts)
      console.log('\n📋 Step 3: Checking for failed records to retry...');
      const failedRecords = OutlookOrientationSchedulingModel.findFailedForRetry(3);
      console.log(`   Found ${failedRecords.length} failed record(s) eligible for retry`);

      for (const record of failedRecords) {
        // Only retry if it's been at least 1 hour since last attempt
        const lastRetry = record.last_retry_at ? new Date(record.last_retry_at) : new Date(0);
        const hoursSinceLastRetry = (Date.now() - lastRetry.getTime()) / (1000 * 60 * 60);

        if (hoursSinceLastRetry < 1) {
          console.log(`   ⏳ Skipping ${record.hire_name} (last retry too recent)`);
          continue;
        }

        stats.totalProcessed++;
        console.log(`\n🔄 Retrying hire: ${record.hire_name} (attempt ${(record.retry_count || 0) + 1}/3)`);

        try {
          const result = await OutlookOrientationScheduler.retryScheduling(record.hire_id);

          if (result.success) {
            stats.successful++;
            console.log(`   ✅ Retry successful`);
          } else {
            stats.failed++;
            stats.errors.push(`${record.hire_name} (retry): ${result.error}`);
            console.error(`   ❌ Retry failed: ${result.error}`);
          }
        } catch (error: any) {
          stats.failed++;
          stats.errors.push(`${record.hire_name} (retry): ${error.message}`);
          console.error(`   ❌ Retry error: ${error.message}`);
        }
      }

      // Step 4: Clean up old records (>90 days)
      console.log('\n📋 Step 4: Cleaning up old records...');
      const deletedCount = OutlookOrientationSchedulingModel.cleanup(90);
      if (deletedCount > 0) {
        console.log(`   🧹 Cleaned up ${deletedCount} old record(s)`);
      } else {
        console.log(`   ✓ No old records to clean up`);
      }

    } catch (error: any) {
      console.error('\n❌ Job execution error:', error.message);
      stats.errors.push(`Job execution error: ${error.message}`);
    } finally {
      this.isRunning = false;
      this.lastRunStats = this.finalizeStats(stats, startTime);
    }

    return this.lastRunStats;
  }

  /**
   * Finalize job statistics and print summary
   */
  private static finalizeStats(stats: JobRunStatistics, startTime: Date): JobRunStatistics {
    const endTime = new Date();
    stats.endTime = endTime.toISOString();
    stats.durationMs = endTime.getTime() - startTime.getTime();

    console.log('\n═══════════════════════════════════════════════════════');
    console.log('📊 Outlook Orientation Schedule Job - Summary');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`   Start: ${new Date(stats.startTime).toLocaleTimeString()}`);
    console.log(`   End: ${new Date(stats.endTime).toLocaleTimeString()}`);
    console.log(`   Duration: ${(stats.durationMs / 1000).toFixed(2)}s`);
    console.log(`   Total Processed: ${stats.totalProcessed}`);
    console.log(`   ✅ Successful: ${stats.successful}`);
    console.log(`   ❌ Failed: ${stats.failed}`);

    if (stats.errors.length > 0) {
      console.log('\n   Errors:');
      stats.errors.forEach(error => console.log(`     - ${error}`));
    }

    // Print current statistics
    const dbStats = OutlookOrientationSchedulingModel.getStatistics();
    console.log('\n   Database Statistics:');
    console.log(`     Total Records: ${dbStats.total}`);
    console.log(`     Pending: ${dbStats.pending}`);
    console.log(`     Scheduled: ${dbStats.scheduled}`);
    console.log(`     Failed: ${dbStats.failed}`);
    console.log(`     Full: ${dbStats.full}`);
    console.log(`     Success Rate: ${dbStats.successRate}`);

    console.log('═══════════════════════════════════════════════════════\n');

    return stats;
  }

  /**
   * Create empty statistics object
   */
  private static createEmptyStats(): JobRunStatistics {
    return {
      runDate: new Date().toISOString().split('T')[0],
      startTime: new Date().toISOString(),
      endTime: new Date().toISOString(),
      durationMs: 0,
      totalProcessed: 0,
      successful: 0,
      failed: 0,
      errors: []
    };
  }

  /**
   * Get last run statistics
   */
  public static getLastRunStats(): JobRunStatistics | null {
    return this.lastRunStats;
  }

  /**
   * Check if job is currently running
   */
  public static isJobRunning(): boolean {
    return this.isRunning;
  }
}

export default OutlookOrientationScheduleJob;
