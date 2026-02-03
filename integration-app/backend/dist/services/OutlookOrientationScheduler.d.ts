/**
 * Outlook Orientation Scheduler Service
 *
 * This service contains the main business logic for scheduling new hires
 * to Outlook-based orientation sessions. It coordinates between:
 * - Outlook calendar (via OutlookService)
 * - Orientation scheduling database (via file storage)
 * - Capacity management and alerting
 *
 * Key responsibilities:
 * - Calculate orientation date (start date - advance days)
 * - Find available orientation sessions in Outlook
 * - Assign new hires to sessions
 * - Handle capacity constraints
 * - Alert when sessions are full
 */
import { OutlookOrientationSession, SessionCapacity } from './OutlookService';
/**
 * Interface for new hire data from hire event
 */
export interface NewHireData {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    startDate: string;
    location?: string;
    timezone?: string;
    hiringManager?: {
        name: string;
        email: string;
    };
}
/**
 * Interface for orientation scheduling result
 */
export interface OrientationSchedulingResult {
    success: boolean;
    hireId: string;
    hireName: string;
    orientationDate: string;
    sessionId?: string;
    eventId?: string;
    teamsLink?: string;
    capacity?: SessionCapacity;
    error?: string;
    warning?: string;
}
/**
 * Outlook Orientation Scheduler Service Class
 *
 * Handles all business logic for Outlook-based orientation scheduling
 */
export declare class OutlookOrientationScheduler {
    /**
     * Main method to schedule a new hire for orientation
     *
     * Process:
     * 1. Resolve candidate location → timezone (using geocoding API)
     * 2. Calculate ideal orientation date (startDate - advanceDays)
     * 3. Convert to candidate's local time
     * 4. Normalize to business hours (9 AM - 5 PM)
     * 5. Search for available orientation sessions
     * 6. Check capacity of found sessions
     * 7. Assign to first available session
     * 8. Add attendee to Outlook event
     * 9. Ensure Teams meeting exists
     * 10. Record scheduling in database
     *
     * @param newHire New hire data from hire event
     * @returns Scheduling result
     */
    static scheduleOrientation(newHire: NewHireData): Promise<OrientationSchedulingResult>;
    /**
     * Calculate the orientation date based on start date and advance days
     *
     * Formula: orientationDate = startDate - advanceDays
     * Example: If start date is 2026-02-15 and advanceDays is 7,
     *          orientation date is 2026-02-08
     *
     * @param startDate Start date in YYYY-MM-DD format
     * @returns Orientation date in YYYY-MM-DD format
     */
    private static calculateOrientationDate;
    /**
     * TIMEZONE-AWARE ORIENTATION DATE CALCULATION
     *
     * Calculate orientation date with timezone conversion and business hours normalization.
     * This ensures that orientation emails/events are scheduled during the candidate's
     * local business hours (9 AM - 5 PM), regardless of server timezone.
     *
     * Process:
     * 1. Calculate raw orientation date (startDate - advanceDays)
     * 2. Set to 9:00 AM in server time
     * 3. Convert to candidate's local timezone
     * 4. Normalize to business hours (9 AM - 5 PM, weekday)
     * 5. Handle DST automatically
     *
     * @param startDate Start date in YYYY-MM-DD format
     * @param candidateTimezone IANA timezone (e.g., "America/Los_Angeles")
     * @returns Orientation date in YYYY-MM-DD format (in candidate's timezone)
     */
    private static calculateOrientationDateWithTimezone;
    /**
     * Find an available orientation session for the given date
     *
     * Search strategy:
     * 1. Look for sessions on the ideal orientation date
     * 2. If none found, expand search window (up to 7 days after)
     * 3. Filter for sessions with available capacity
     * 4. Prefer sessions matching location/timezone if specified
     * 5. Return the earliest available session
     *
     * @param orientationDate Ideal orientation date (YYYY-MM-DD)
     * @param location Optional location preference
     * @param timezone Optional timezone preference
     * @returns First available session or null if none found
     */
    static findAvailableSession(orientationDate: string, location?: string, timezone?: string): Promise<OutlookOrientationSession | null>;
    /**
     * Assign a new hire to a specific orientation session
     *
     * Steps:
     * 1. Add new hire as attendee to Outlook event
     * 2. Ensure Teams meeting link exists
     * 3. Record successful scheduling in database
     *
     * @param newHire New hire data
     * @param session Orientation session to assign to
     * @returns Scheduling result
     */
    static assignToSession(newHire: NewHireData, session: OutlookOrientationSession): Promise<OrientationSchedulingResult>;
    /**
     * Record orientation scheduling in file-based database
     *
     * Creates or updates orientation scheduling record with status and details.
     *
     * @param newHire New hire data
     * @param orientationDate Calculated orientation date
     * @param sessionId Outlook event ID (if assigned)
     * @param status Scheduling status
     * @param errorMessage Error message (if failed)
     */
    private static recordScheduling;
    /**
     * Retry failed orientation scheduling
     *
     * Re-attempts scheduling for a hire that previously failed.
     *
     * @param hireId Hire ID to retry
     * @returns Scheduling result
     */
    static retryScheduling(hireId: string): Promise<OrientationSchedulingResult>;
    /**
     * Get orientation scheduling status for a hire
     *
     * @param hireId Hire ID
     * @returns Scheduling records for the hire
     */
    static getSchedulingStatus(hireId: string): any[];
    /**
     * Get all capacity alerts (sessions that are full or near capacity)
     *
     * @returns Array of capacity alert data
     */
    static getCapacityAlerts(): Promise<any[]>;
}
export default OutlookOrientationScheduler;
//# sourceMappingURL=OutlookOrientationScheduler.d.ts.map