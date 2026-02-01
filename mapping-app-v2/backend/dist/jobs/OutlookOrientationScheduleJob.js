"use strict";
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
exports.OutlookOrientationScheduleJob = void 0;
const cron = __importStar(require("node-cron"));
const OutlookOrientationScheduling_1 = __importStar(require("../models/OutlookOrientationScheduling"));
const OutlookOrientationScheduler_1 = __importDefault(require("../services/OutlookOrientationScheduler"));
const msGraph_config_1 = require("../config/msGraph.config");
/**
 * Outlook Orientation Schedule Job Class
 *
 * Manages the cron job for automated orientation scheduling
 */
class OutlookOrientationScheduleJob {
    /**
     * Start the cron job
     *
     * Runs daily at 7:00 AM
     * Use timezone option if needed: { timezone: 'America/New_York' }
     */
    static start() {
        if (this.cronJob) {
            console.log('⚠️ Outlook orientation schedule job is already running');
            return;
        }
        // Check if Microsoft Graph is configured
        if (!(0, msGraph_config_1.isMsGraphConfigured)()) {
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
    static stop() {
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
    static async runJob() {
        if (this.isRunning) {
            console.log('⚠️ Job is already running, skipping this execution');
            return this.lastRunStats || this.createEmptyStats();
        }
        this.isRunning = true;
        const startTime = new Date();
        const stats = {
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
            if (!(0, msGraph_config_1.isMsGraphConfigured)()) {
                const error = 'Microsoft Graph not configured - job cannot run';
                console.error(`❌ ${error}`);
                stats.errors.push(error);
                return this.finalizeStats(stats, startTime);
            }
            // Step 1: Find pending orientations for today
            console.log('📋 Step 1: Finding pending orientations...');
            const pendingRecords = OutlookOrientationScheduling_1.default.findPendingForToday();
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
                    const newHire = {
                        id: record.hire_id,
                        firstName: record.hire_name.split(' ')[0],
                        lastName: record.hire_name.split(' ').slice(1).join(' '),
                        email: record.hire_email,
                        startDate: record.start_date
                    };
                    // Schedule orientation
                    const result = await OutlookOrientationScheduler_1.default.scheduleOrientation(newHire);
                    if (result.success) {
                        // Update record status to scheduled
                        OutlookOrientationScheduling_1.default.updateStatus(record.id, OutlookOrientationScheduling_1.OrientationSchedulingStatus.SCHEDULED, {
                            outlook_event_id: result.eventId,
                            orientation_session_id: result.sessionId,
                            teams_meeting_link: result.teamsLink,
                            capacity_at_scheduling: result.capacity ? {
                                current: result.capacity.currentAttendees,
                                max: result.capacity.maxCapacity,
                                available: result.capacity.availableSlots
                            } : undefined
                        });
                        stats.successful++;
                        console.log(`   ✅ Successfully scheduled to session ${result.sessionId}`);
                    }
                    else {
                        // Update record status to failed
                        const status = result.error?.includes('capacity')
                            ? OutlookOrientationScheduling_1.OrientationSchedulingStatus.FULL
                            : OutlookOrientationScheduling_1.OrientationSchedulingStatus.FAILED;
                        OutlookOrientationScheduling_1.default.updateStatus(record.id, status, {
                            error_message: result.error
                        });
                        OutlookOrientationScheduling_1.default.incrementRetryCount(record.id);
                        stats.failed++;
                        stats.errors.push(`${record.hire_name}: ${result.error}`);
                        console.error(`   ❌ Scheduling failed: ${result.error}`);
                    }
                }
                catch (error) {
                    // Handle unexpected errors
                    OutlookOrientationScheduling_1.default.updateStatus(record.id, OutlookOrientationScheduling_1.OrientationSchedulingStatus.FAILED, {
                        error_message: error.message
                    });
                    OutlookOrientationScheduling_1.default.incrementRetryCount(record.id);
                    stats.failed++;
                    stats.errors.push(`${record.hire_name}: ${error.message}`);
                    console.error(`   ❌ Unexpected error: ${error.message}`);
                }
            }
            // Step 3: Retry previously failed records (up to 3 attempts)
            console.log('\n📋 Step 3: Checking for failed records to retry...');
            const failedRecords = OutlookOrientationScheduling_1.default.findFailedForRetry(3);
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
                    const result = await OutlookOrientationScheduler_1.default.retryScheduling(record.hire_id);
                    if (result.success) {
                        stats.successful++;
                        console.log(`   ✅ Retry successful`);
                    }
                    else {
                        stats.failed++;
                        stats.errors.push(`${record.hire_name} (retry): ${result.error}`);
                        console.error(`   ❌ Retry failed: ${result.error}`);
                    }
                }
                catch (error) {
                    stats.failed++;
                    stats.errors.push(`${record.hire_name} (retry): ${error.message}`);
                    console.error(`   ❌ Retry error: ${error.message}`);
                }
            }
            // Step 4: Clean up old records (>90 days)
            console.log('\n📋 Step 4: Cleaning up old records...');
            const deletedCount = OutlookOrientationScheduling_1.default.cleanup(90);
            if (deletedCount > 0) {
                console.log(`   🧹 Cleaned up ${deletedCount} old record(s)`);
            }
            else {
                console.log(`   ✓ No old records to clean up`);
            }
        }
        catch (error) {
            console.error('\n❌ Job execution error:', error.message);
            stats.errors.push(`Job execution error: ${error.message}`);
        }
        finally {
            this.isRunning = false;
            this.lastRunStats = this.finalizeStats(stats, startTime);
        }
        return this.lastRunStats;
    }
    /**
     * Finalize job statistics and print summary
     */
    static finalizeStats(stats, startTime) {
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
        const dbStats = OutlookOrientationScheduling_1.default.getStatistics();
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
    static createEmptyStats() {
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
    static getLastRunStats() {
        return this.lastRunStats;
    }
    /**
     * Check if job is currently running
     */
    static isJobRunning() {
        return this.isRunning;
    }
}
exports.OutlookOrientationScheduleJob = OutlookOrientationScheduleJob;
OutlookOrientationScheduleJob.cronJob = null;
OutlookOrientationScheduleJob.isRunning = false;
OutlookOrientationScheduleJob.lastRunStats = null;
exports.default = OutlookOrientationScheduleJob;
//# sourceMappingURL=OutlookOrientationScheduleJob.js.map