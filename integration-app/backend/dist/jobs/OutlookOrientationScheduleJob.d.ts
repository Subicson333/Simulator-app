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
export declare class OutlookOrientationScheduleJob {
    private static cronJob;
    private static isRunning;
    private static lastRunStats;
    /**
     * Start the cron job
     *
     * Runs daily at 7:00 AM
     * Use timezone option if needed: { timezone: 'America/New_York' }
     */
    static start(): void;
    /**
     * Stop the cron job
     */
    static stop(): void;
    /**
     * Run the job manually (for testing or immediate execution)
     *
     * @returns Job statistics
     */
    static runJob(): Promise<JobRunStatistics>;
    /**
     * Finalize job statistics and print summary
     */
    private static finalizeStats;
    /**
     * Create empty statistics object
     */
    private static createEmptyStats;
    /**
     * Get last run statistics
     */
    static getLastRunStats(): JobRunStatistics | null;
    /**
     * Check if job is currently running
     */
    static isJobRunning(): boolean;
}
export default OutlookOrientationScheduleJob;
//# sourceMappingURL=OutlookOrientationScheduleJob.d.ts.map