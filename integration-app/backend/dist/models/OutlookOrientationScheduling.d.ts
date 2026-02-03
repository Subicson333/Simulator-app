/**
 * Outlook Orientation Scheduling Model
 *
 * This model represents orientation scheduling data for the Outlook calendar integration.
 * It stores information about new hire orientation assignments to Outlook calendar events.
 *
 * Data is persisted in JSON format using the FileStorage utility.
 * File: outlook-orientation-scheduling.json
 *
 * Database-equivalent table structure:
 * - id (primary key)
 * - hire_id (foreign key to candidate/hire)
 * - start_date (hire's actual start date)
 * - schedule_trigger_date (date when orientation should be scheduled, typically start_date - 7 days)
 * - status (pending | scheduled | failed | full)
 * - orientation_session_id (Outlook event ID)
 * - outlook_event_id (same as orientation_session_id)
 * - created_at (timestamp)
 * - scheduled_at (timestamp when successfully scheduled)
 * - error_message (if status is failed)
 *
 * Indexes (conceptual, implemented via filtering):
 * - (schedule_trigger_date, status) for job scheduler queries
 * - (hire_id) for hire-specific lookups
 */
/**
 * Orientation scheduling status enum
 */
export declare enum OrientationSchedulingStatus {
    PENDING = "pending",// Waiting to be scheduled (7 days before start)
    SCHEDULED = "scheduled",// Successfully assigned to orientation session
    FAILED = "failed",// Scheduling attempt failed
    FULL = "full"
}
/**
 * Outlook Orientation Scheduling record interface
 */
export interface OutlookOrientationScheduling {
    id: string;
    hire_id: string;
    hire_name: string;
    hire_email: string;
    start_date: string;
    orientation_date: string;
    schedule_trigger_date: string;
    status: OrientationSchedulingStatus;
    orientation_session_id: string | null;
    outlook_event_id: string | null;
    teams_meeting_link?: string;
    capacity_at_scheduling?: {
        current: number;
        max: number;
        available: number;
    };
    created_at: string;
    scheduled_at?: string;
    updated_at: string;
    error_message?: string;
    retry_count?: number;
    last_retry_at?: string;
}
/**
 * Outlook Orientation Scheduling Model
 *
 * Provides CRUD operations for orientation scheduling records
 */
export declare class OutlookOrientationSchedulingModel {
    private static readonly STORAGE_KEY;
    /**
     * Create a new orientation scheduling record
     *
     * @param data Partial scheduling data (id, timestamps auto-generated)
     * @returns Created record
     */
    static create(data: Omit<OutlookOrientationScheduling, 'id' | 'created_at' | 'updated_at'>): OutlookOrientationScheduling;
    /**
     * Find a scheduling record by ID
     *
     * @param id Record ID
     * @returns Record or null if not found
     */
    static findById(id: string): OutlookOrientationScheduling | null;
    /**
     * Find all scheduling records for a specific hire
     *
     * @param hireId Hire ID
     * @returns Array of scheduling records
     */
    static findByHireId(hireId: string): OutlookOrientationScheduling[];
    /**
     * Find records by status
     *
     * @param status Status to filter by
     * @returns Array of matching records
     */
    static findByStatus(status: OrientationSchedulingStatus): OutlookOrientationScheduling[];
    /**
     * Find records that need to be scheduled today
     *
     * Used by the job scheduler to process pending orientations.
     * Finds records where schedule_trigger_date is today or past and status is pending.
     *
     * @returns Array of records to schedule
     */
    static findPendingForToday(): OutlookOrientationScheduling[];
    /**
     * Find failed records that can be retried
     *
     * @param maxRetries Maximum retry count to include
     * @returns Array of failed records
     */
    static findFailedForRetry(maxRetries?: number): OutlookOrientationScheduling[];
    /**
     * Update a scheduling record
     *
     * @param id Record ID
     * @param updates Partial record data to update
     * @returns Updated record or null if not found
     */
    static update(id: string, updates: Partial<OutlookOrientationScheduling>): OutlookOrientationScheduling | null;
    /**
     * Update scheduling status
     *
     * @param id Record ID
     * @param status New status
     * @param additionalData Additional data to update (e.g., error_message, scheduled_at)
     * @returns Updated record or null if not found
     */
    static updateStatus(id: string, status: OrientationSchedulingStatus, additionalData?: Partial<OutlookOrientationScheduling>): OutlookOrientationScheduling | null;
    /**
     * Increment retry count for a failed record
     *
     * @param id Record ID
     * @returns Updated record or null if not found
     */
    static incrementRetryCount(id: string): OutlookOrientationScheduling | null;
    /**
     * Get all scheduling records
     *
     * @returns Array of all records
     */
    static findAll(): OutlookOrientationScheduling[];
    /**
     * Delete a scheduling record
     *
     * @param id Record ID
     * @returns true if deleted, false if not found
     */
    static delete(id: string): boolean;
    /**
     * Get scheduling statistics
     *
     * @returns Statistics object
     */
    static getStatistics(): {
        total: number;
        pending: number;
        scheduled: number;
        failed: number;
        full: number;
        successRate: string;
    };
    /**
     * Get upcoming orientations (scheduled for future dates)
     *
     * @param daysAhead Number of days to look ahead (default: 30)
     * @returns Array of upcoming orientation records
     */
    static getUpcoming(daysAhead?: number): OutlookOrientationScheduling[];
    /**
     * Clean up old records (older than specified days)
     *
     * @param daysToKeep Number of days to keep records (default: 90)
     * @returns Number of records deleted
     */
    static cleanup(daysToKeep?: number): number;
}
export default OutlookOrientationSchedulingModel;
//# sourceMappingURL=OutlookOrientationScheduling.d.ts.map