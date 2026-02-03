"use strict";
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutlookOrientationScheduler = void 0;
const OutlookService_1 = __importDefault(require("./OutlookService"));
const fileStorage_1 = require("../utils/fileStorage");
const msGraph_config_1 = require("../config/msGraph.config");
const TimezoneService_1 = __importDefault(require("./TimezoneService"));
/**
 * Outlook Orientation Scheduler Service Class
 *
 * Handles all business logic for Outlook-based orientation scheduling
 */
class OutlookOrientationScheduler {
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
    static async scheduleOrientation(newHire) {
        const hireName = `${newHire.firstName} ${newHire.lastName}`;
        console.log('\n🎯 Starting Outlook orientation scheduling (Timezone-Aware)...');
        console.log(`   Hire: ${hireName}`);
        console.log(`   Email: ${newHire.email}`);
        console.log(`   Start Date: ${newHire.startDate}`);
        console.log(`   Location: ${newHire.location || 'Not provided'}`);
        try {
            // Step 1: Resolve timezone from location
            let candidateTimezone = newHire.timezone; // May be provided directly
            if (!candidateTimezone && newHire.location) {
                console.log(`\n🌍 Resolving timezone from location...`);
                const resolvedTimezone = await TimezoneService_1.default.getTimezoneFromLocation(newHire.location);
                candidateTimezone = resolvedTimezone ?? undefined;
                if (candidateTimezone) {
                    console.log(`   ✅ Resolved timezone: ${candidateTimezone}`);
                }
                else {
                    console.warn(`   ⚠️ Could not resolve timezone for location: ${newHire.location}`);
                    console.warn(`   ⚠️ Falling back to default timezone (America/New_York)`);
                    candidateTimezone = 'America/New_York';
                }
            }
            else if (!candidateTimezone) {
                console.warn(`   ⚠️ No location or timezone provided, using default (America/New_York)`);
                candidateTimezone = 'America/New_York';
            }
            // Update newHire object with resolved timezone
            newHire.timezone = candidateTimezone;
            // Step 2: Calculate orientation date and adjust for timezone + business hours
            const orientationDate = await this.calculateOrientationDateWithTimezone(newHire.startDate, candidateTimezone);
            console.log(`   📅 Calculated Orientation Date: ${orientationDate} (${candidateTimezone})`);
            // Step 3: Find available session
            const session = await this.findAvailableSession(orientationDate, newHire.location, newHire.timezone);
            if (!session) {
                const error = 'No available orientation sessions found in the search window';
                console.error(`❌ ${error}`);
                // Record failed scheduling
                await this.recordScheduling(newHire, orientationDate, null, 'failed', error);
                return {
                    success: false,
                    hireId: newHire.id,
                    hireName,
                    orientationDate,
                    error
                };
            }
            // Step 4: Check capacity
            const capacity = OutlookService_1.default.checkCapacity(session);
            if (capacity.isFull) {
                const warning = `Session is at capacity (${capacity.currentAttendees}/${capacity.maxCapacity})`;
                console.warn(`⚠️ ${warning}`);
                // Alert PX Ops team
                OutlookService_1.default.alertCapacityFull(session, capacity);
                // Record as failed due to capacity
                await this.recordScheduling(newHire, orientationDate, session.id, 'failed', warning);
                return {
                    success: false,
                    hireId: newHire.id,
                    hireName,
                    orientationDate,
                    sessionId: session.id,
                    error: warning,
                    capacity
                };
            }
            // Step 5: Assign to session
            const result = await this.assignToSession(newHire, session);
            return result;
        }
        catch (error) {
            console.error('❌ Outlook orientation scheduling failed:', error.message);
            const orientationDate = this.calculateOrientationDate(newHire.startDate);
            await this.recordScheduling(newHire, orientationDate, null, 'failed', error.message);
            return {
                success: false,
                hireId: newHire.id,
                hireName,
                orientationDate,
                error: error.message
            };
        }
    }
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
    static calculateOrientationDate(startDate) {
        const start = new Date(startDate);
        const advanceDays = msGraph_config_1.msGraphConfig.orientationAdvanceDays;
        const orientation = new Date(start);
        orientation.setDate(orientation.getDate() - advanceDays);
        return orientation.toISOString().split('T')[0];
    }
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
    static async calculateOrientationDateWithTimezone(startDate, candidateTimezone) {
        console.log(`\n📅 Calculating timezone-aware orientation date...`);
        console.log(`   Start Date: ${startDate}`);
        console.log(`   Candidate Timezone: ${candidateTimezone}`);
        const advanceDays = msGraph_config_1.msGraphConfig.orientationAdvanceDays;
        console.log(`   Advance Days: ${advanceDays}`);
        // Step 1: Calculate raw orientation date
        const start = new Date(startDate);
        const orientationDateTime = new Date(start);
        orientationDateTime.setDate(orientationDateTime.getDate() - advanceDays);
        orientationDateTime.setHours(9, 0, 0, 0); // Set to 9 AM
        console.log(`   Raw Orientation DateTime: ${orientationDateTime.toISOString()}`);
        // Step 2: Convert to candidate's local time
        const localDateTime = TimezoneService_1.default.convertToLocalTime(orientationDateTime, candidateTimezone);
        console.log(`   Local DateTime: ${localDateTime.toLocaleString()} (${candidateTimezone})`);
        // Step 3: Normalize to business hours
        const normalizedDateTime = TimezoneService_1.default.normalizeToBusinessHours(localDateTime);
        console.log(`   Normalized DateTime: ${normalizedDateTime.toLocaleString()}`);
        // Step 4: Return date in YYYY-MM-DD format
        const finalDate = normalizedDateTime.toISOString().split('T')[0];
        console.log(`   ✅ Final Orientation Date: ${finalDate}`);
        return finalDate;
    }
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
    static async findAvailableSession(orientationDate, location, timezone) {
        console.log('🔍 Searching for available orientation session...');
        console.log(`   Target date: ${orientationDate}`);
        if (location)
            console.log(`   Location preference: ${location}`);
        if (timezone)
            console.log(`   Timezone preference: ${timezone}`);
        try {
            // Build search window
            const searchStart = new Date(orientationDate);
            searchStart.setDate(searchStart.getDate() - msGraph_config_1.orientationSearchWindow.daysBeforeOrientation);
            const searchEnd = new Date(orientationDate);
            searchEnd.setDate(searchEnd.getDate() + msGraph_config_1.orientationSearchWindow.daysAfterOrientation);
            const startISO = searchStart.toISOString();
            const endISO = searchEnd.toISOString();
            console.log(`   Search window: ${startISO} to ${endISO}`);
            // Get all orientation sessions in the window
            const sessions = await OutlookService_1.default.getOrientationSessions(startISO, endISO);
            if (sessions.length === 0) {
                console.log('   No orientation sessions found in search window');
                return null;
            }
            // Filter for sessions with available capacity
            const availableSessions = sessions.filter(session => {
                const capacity = OutlookService_1.default.checkCapacity(session);
                return !capacity.isFull;
            });
            if (availableSessions.length === 0) {
                console.log('   All sessions are at capacity');
                return null;
            }
            // Sort by preference: exact date match, then location/timezone match, then earliest
            const sortedSessions = availableSessions.sort((a, b) => {
                // Prefer sessions on the exact orientation date
                const aDate = new Date(a.start.dateTime).toISOString().split('T')[0];
                const bDate = new Date(b.start.dateTime).toISOString().split('T')[0];
                if (aDate === orientationDate && bDate !== orientationDate)
                    return -1;
                if (aDate !== orientationDate && bDate === orientationDate)
                    return 1;
                // Then prefer location match
                if (location) {
                    const aLocationMatch = a.location?.displayName?.toLowerCase().includes(location.toLowerCase());
                    const bLocationMatch = b.location?.displayName?.toLowerCase().includes(location.toLowerCase());
                    if (aLocationMatch && !bLocationMatch)
                        return -1;
                    if (!aLocationMatch && bLocationMatch)
                        return 1;
                }
                // Then prefer timezone match
                if (timezone) {
                    const aTimezoneMatch = a.start.timeZone === timezone;
                    const bTimezoneMatch = b.start.timeZone === timezone;
                    if (aTimezoneMatch && !bTimezoneMatch)
                        return -1;
                    if (!aTimezoneMatch && bTimezoneMatch)
                        return 1;
                }
                // Finally, earliest session wins
                return new Date(a.start.dateTime).getTime() - new Date(b.start.dateTime).getTime();
            });
            const selectedSession = sortedSessions[0];
            console.log(`✅ Found available session: ${selectedSession.subject}`);
            console.log(`   Date: ${new Date(selectedSession.start.dateTime).toLocaleString()}`);
            return selectedSession;
        }
        catch (error) {
            console.error('❌ Error finding available session:', error.message);
            throw error;
        }
    }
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
    static async assignToSession(newHire, session) {
        const hireName = `${newHire.firstName} ${newHire.lastName}`;
        console.log('✏️ Assigning hire to session...');
        try {
            // Step 1: Add attendee to Outlook event
            const updatedEvent = await OutlookService_1.default.addAttendeeToEvent(session.id, newHire.email, hireName);
            // Step 2: Ensure Teams meeting exists
            let teamsLink;
            try {
                teamsLink = await OutlookService_1.default.createTeamsMeeting(session.id);
                console.log(`   Teams link: ${teamsLink}`);
            }
            catch (error) {
                console.warn('⚠️ Could not create Teams meeting:', error.message);
                // Continue even if Teams meeting creation fails
                teamsLink = session.onlineMeeting?.joinUrl;
            }
            // Step 3: Check updated capacity
            const capacity = OutlookService_1.default.checkCapacity(updatedEvent);
            // Step 4: Alert if near capacity
            if (capacity.isNearCapacity) {
                console.warn(`⚠️ Session is near capacity: ${capacity.currentAttendees}/${capacity.maxCapacity}`);
                if (capacity.isFull) {
                    OutlookService_1.default.alertCapacityFull(updatedEvent, capacity);
                }
            }
            // Step 5: Record successful scheduling
            const orientationDate = this.calculateOrientationDate(newHire.startDate);
            await this.recordScheduling(newHire, orientationDate, session.id, 'scheduled');
            console.log('✅ Hire successfully assigned to orientation session');
            return {
                success: true,
                hireId: newHire.id,
                hireName,
                orientationDate,
                sessionId: session.id,
                eventId: session.id,
                teamsLink,
                capacity,
                warning: capacity.isNearCapacity ? 'Session is near capacity' : undefined
            };
        }
        catch (error) {
            console.error('❌ Failed to assign hire to session:', error.message);
            const orientationDate = this.calculateOrientationDate(newHire.startDate);
            await this.recordScheduling(newHire, orientationDate, session.id, 'failed', error.message);
            throw error;
        }
    }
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
    static async recordScheduling(newHire, orientationDate, sessionId, status, errorMessage) {
        try {
            const record = {
                id: `outlook-orientation-${newHire.id}-${Date.now()}`,
                hire_id: newHire.id,
                hire_name: `${newHire.firstName} ${newHire.lastName}`,
                hire_email: newHire.email,
                start_date: newHire.startDate,
                orientation_date: orientationDate,
                schedule_trigger_date: orientationDate,
                status,
                orientation_session_id: sessionId,
                outlook_event_id: sessionId,
                error_message: errorMessage,
                created_at: new Date().toISOString(),
                scheduled_at: status === 'scheduled' ? new Date().toISOString() : undefined,
                updated_at: new Date().toISOString()
            };
            // Store in file-based storage (outlook-orientation-scheduling.json)
            const existingRecords = fileStorage_1.FileStorage.readFile('outlook-orientation-scheduling') || [];
            existingRecords.push(record);
            fileStorage_1.FileStorage.writeFile('outlook-orientation-scheduling', existingRecords);
            console.log(`📝 Outlook scheduling record saved: ${record.id} (${status})`);
        }
        catch (error) {
            console.error('⚠️ Failed to record scheduling (non-blocking):', error.message);
            // Don't throw - this is a non-critical operation
        }
    }
    /**
     * Retry failed orientation scheduling
     *
     * Re-attempts scheduling for a hire that previously failed.
     *
     * @param hireId Hire ID to retry
     * @returns Scheduling result
     */
    static async retryScheduling(hireId) {
        console.log(`🔄 Retrying Outlook orientation scheduling for hire: ${hireId}`);
        try {
            // Find the hire's scheduling record
            const records = fileStorage_1.FileStorage.readFile('outlook-orientation-scheduling') || [];
            const hireRecords = records.filter((r) => r.hire_id === hireId);
            if (hireRecords.length === 0) {
                throw new Error(`No scheduling record found for hire: ${hireId}`);
            }
            // Get the most recent record
            const latestRecord = hireRecords.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
            // Reconstruct hire data
            const newHire = {
                id: latestRecord.hire_id,
                firstName: latestRecord.hire_name.split(' ')[0],
                lastName: latestRecord.hire_name.split(' ').slice(1).join(' '),
                email: latestRecord.hire_email,
                startDate: latestRecord.start_date
            };
            // Retry scheduling
            return await this.scheduleOrientation(newHire);
        }
        catch (error) {
            console.error('❌ Retry scheduling failed:', error.message);
            throw error;
        }
    }
    /**
     * Get orientation scheduling status for a hire
     *
     * @param hireId Hire ID
     * @returns Scheduling records for the hire
     */
    static getSchedulingStatus(hireId) {
        const records = fileStorage_1.FileStorage.readFile('outlook-orientation-scheduling') || [];
        return records.filter((r) => r.hire_id === hireId);
    }
    /**
     * Get all capacity alerts (sessions that are full or near capacity)
     *
     * @returns Array of capacity alert data
     */
    static async getCapacityAlerts() {
        try {
            // Get orientation sessions for the next 30 days
            const today = new Date();
            const endDate = new Date();
            endDate.setDate(endDate.getDate() + 30);
            const sessions = await OutlookService_1.default.getOrientationSessions(today.toISOString(), endDate.toISOString());
            // Check capacity for each session
            const alerts = sessions
                .map(session => {
                const capacity = OutlookService_1.default.checkCapacity(session);
                return {
                    session,
                    capacity
                };
            })
                .filter(item => item.capacity.isFull || item.capacity.isNearCapacity)
                .map(item => ({
                sessionId: item.session.id,
                subject: item.session.subject,
                startDate: item.session.start.dateTime,
                currentAttendees: item.capacity.currentAttendees,
                maxCapacity: item.capacity.maxCapacity,
                availableSlots: item.capacity.availableSlots,
                isFull: item.capacity.isFull,
                isNearCapacity: item.capacity.isNearCapacity
            }));
            return alerts;
        }
        catch (error) {
            console.error('❌ Failed to get capacity alerts:', error.message);
            return [];
        }
    }
}
exports.OutlookOrientationScheduler = OutlookOrientationScheduler;
exports.default = OutlookOrientationScheduler;
//# sourceMappingURL=OutlookOrientationScheduler.js.map