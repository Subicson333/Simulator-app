export declare class BackgroundSchedulerService {
    private static isRunning;
    private static jobInterval;
    private static processedSchedules;
    /**
     * Start the background scheduler (non-blocking, idempotent)
     * Runs every 60 seconds
     */
    static startScheduler(): void;
    /**
     * Stop the scheduler gracefully
     */
    static stopScheduler(): void;
    /**
     * Core scheduling logic (restart-safe, idempotent)
     * Processes all pending schedules and sends emails
     */
    private static processSchedules;
    /**
     * Send orientation emails (calendar invite + notification)
     * Non-blocking
     */
    private static sendOrientationEmails;
    /**
     * Send calendar invite (mock implementation)
     */
    private static sendCalendarInvite;
    /**
     * Mock email sending with tracking
     */
    private static sendEmail;
    /**
     * Get scheduler status
     */
    static getSchedulerStatus(): {
        isRunning: boolean;
        processedSchedules: number;
        totalSchedules: number;
    };
    /**
     * Reset scheduler (for testing/debugging)
     */
    static resetScheduler(): void;
}
//# sourceMappingURL=BackgroundSchedulerService.d.ts.map