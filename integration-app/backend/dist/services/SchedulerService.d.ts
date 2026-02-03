export interface ScheduleConfig {
    offsetDays: number;
    baseHour: number;
    autoSend: boolean;
}
export interface ScheduledOrientation {
    id: string;
    candidateId: string;
    candidateName: string;
    candidateEmail: string;
    candidateLocation: string;
    startDate: string;
    orientationDate: string;
    orientationTime: string;
    timezone: string;
    status: "pending" | "ready" | "sent" | "failed";
    scheduledAt: string;
    sentAt?: string;
    error?: string;
}
declare class SchedulerService {
    private scheduleFile;
    private configFile;
    private config;
    constructor();
    private ensureDataDirectory;
    private loadConfig;
    private saveConfig;
    updateConfig(config: Partial<ScheduleConfig>): ScheduleConfig;
    getConfig(): ScheduleConfig;
    private generateId;
    private getSchedules;
    private saveSchedules;
    private parseDateOnly;
    private normalizeToUTCStart;
    /**
     * Schedule an orientation for a candidate with 7-day smart trigger logic
     *
     * Rules:
     * - Orientation date = Start date (always)
     * - If start date > 7 days away: Schedule email to send 7 days before start date
     * - If start date ≤ 7 days away: Send immediately
     */
    scheduleOrientation(candidateId: string, candidateName: string, candidateEmail: string, candidateLocation: string, startDate: string): Promise<ScheduledOrientation>;
    /**
     * Get all pending orientations
     */
    getPendingOrientations(): ScheduledOrientation[];
    /**
     * Get orientations that are ready to send (immediate or due)
     * Includes:
     * - Status "ready" (within 7 days, should send immediately)
     * - Status "pending" where we've reached 7 days before start date
     */
    getDueOrientations(): ScheduledOrientation[];
    /**
     * Process and send all due orientation emails
     */
    processDueOrientations(): Promise<{
        sent: number;
        failed: number;
    }>;
    /**
     * Generate ICS calendar invite
     */
    private generateCalendarInvite;
    /**
     * Manually trigger orientation for a candidate (for immediate sending)
     */
    triggerOrientationNow(candidateId: string): Promise<boolean>;
    /**
     * Get schedule by candidate ID
     */
    getScheduleByCandidateId(candidateId: string): ScheduledOrientation | null;
    /**
     * Get all schedules
     */
    getAllSchedules(): ScheduledOrientation[];
    /**
     * Get scheduler statistics
     */
    getStats(): {
        total: number;
        pending: number;
        sent: number;
        failed: number;
    };
}
declare const _default: SchedulerService;
export default _default;
//# sourceMappingURL=SchedulerService.d.ts.map