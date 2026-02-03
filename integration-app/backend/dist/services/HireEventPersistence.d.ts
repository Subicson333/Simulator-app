export interface HireEvent {
    timestamp: string;
    eventType: string;
    payload: any;
    status: 'pending' | 'processed' | 'failed';
    jiraIssueKey?: string;
    error?: string;
}
export declare class HireEventPersistence {
    /**
     * Ensure the data directory and file exist
     */
    private static ensureFileExists;
    /**
     * Read all hire events from the JSON file
     */
    static readEvents(): HireEvent[];
    /**
     * Write events to the JSON file
     */
    private static writeEvents;
    /**
     * Append a new hire event to the file
     */
    static appendEvent(eventData: any): HireEvent;
    /**
     * Update an event's status after processing
     */
    static updateEventStatus(timestamp: string, status: 'processed' | 'failed', jiraIssueKey?: string, error?: string): void;
    /**
     * Get all pending events for retry
     */
    static getPendingEvents(): HireEvent[];
}
//# sourceMappingURL=HireEventPersistence.d.ts.map