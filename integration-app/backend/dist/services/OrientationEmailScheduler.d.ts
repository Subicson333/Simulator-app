/**
 * Orientation Email Scheduler
 * Background service that processes scheduled orientation emails
 *
 * Rules:
 * - Checks every 60 seconds for due emails
 * - Sends emails for schedules with status "ready" (immediate)
 * - Sends emails for schedules with status "pending" when 7-day threshold is reached
 * - Timezone-aware processing
 */
export declare class OrientationEmailScheduler {
    private static isRunning;
    private static jobInterval;
    private static readonly CHECK_INTERVAL_MS;
    /**
     * Start the background scheduler
     */
    static start(): void;
    /**
     * Stop the scheduler
     */
    static stop(): void;
    /**
     * Process all scheduled emails that are due
     */
    private static processScheduledEmails;
    /**
     * Send orientation email for a specific schedule
     */
    private static sendOrientationEmail;
    /**
     * Get scheduler status
     */
    static getStatus(): {
        running: boolean;
        checkIntervalSeconds: number;
    };
    /**
     * Manually trigger processing (for testing)
     */
    static triggerManualCheck(): Promise<void>;
}
export default OrientationEmailScheduler;
//# sourceMappingURL=OrientationEmailScheduler.d.ts.map