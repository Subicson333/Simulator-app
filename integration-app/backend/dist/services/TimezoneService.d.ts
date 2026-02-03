export interface TimezoneMapping {
    location: string;
    timezone: string;
    utcOffset: string;
    country: string;
}
declare class TimezoneService {
    private timezoneMap;
    private readonly GEOCODING_API;
    constructor();
    private initializeTimezones;
    getTimezoneByLocation(location: string): TimezoneMapping | null;
    getAllTimezones(): TimezoneMapping[];
    /**
     * Convert a time from one timezone to another
     */
    convertTime(time: string, // HH:MM format
    fromTimezone: string, toTimezone: string): string;
    /**
     * Get local time string in a specific timezone
     */
    getLocalTimeInTimezone(date: Date, timezone: string): string;
    /**
     * Check if a time is reasonable (not in night hours)
     */
    isReasonableHour(hour: number): boolean;
    /**
     * Get orientation time adjusted for timezone
     */
    getOrientationTimeInLocalTimezone(baseHour: number, timezone: string): string;
    /**
     * CORE FUNCTION 1: Resolve location → IANA timezone using geocoding API
     *
     * Attempts to resolve timezone in this order:
     * 1. Check local cache (in-memory map)
     * 2. Call Open-Meteo Geocoding API
     * 3. Cache the result for future use
     *
     * @param location Location string (e.g., "San Francisco, CA", "Chicago, IL")
     * @returns IANA timezone string or null if not found
     */
    getTimezoneFromLocation(location: string): Promise<string | null>;
    /**
     * CORE FUNCTION 2: Convert reference time to candidate's local time
     *
     * Converts a date/time from one timezone to another timezone.
     * Automatically handles DST transitions.
     *
     * @param dateTime Date object (typically server time)
     * @param targetTimezone IANA timezone to convert to
     * @returns Date object representing the same moment in target timezone
     */
    convertToLocalTime(dateTime: Date, targetTimezone: string): Date;
    /**
     * CORE FUNCTION 3: Normalize datetime to business hours (9 AM - 5 PM)
     *
     * Enforces business hours window:
     * - Before 9:00 AM → shift to 9:00 AM same day
     * - After 5:00 PM → shift to 9:00 AM next business day
     * - Saturday → shift to Monday 9:00 AM
     * - Sunday → shift to Monday 9:00 AM
     *
     * @param localDateTime Date in candidate's local timezone
     * @returns Adjusted date within business hours
     */
    normalizeToBusinessHours(localDateTime: Date): Date;
    /**
     * Calculate schedule trigger time for orientation
     * Typically 7 days before start date, adjusted to business hours
     *
     * @param startDate Candidate's start date (YYYY-MM-DD)
     * @param timezone Candidate's IANA timezone
     * @param advanceDays Days before start date to schedule (default: 7)
     * @returns Adjusted schedule trigger time
     */
    calculateScheduleTriggerTime(startDate: string, timezone: string, advanceDays?: number): Date;
}
declare const _default: TimezoneService;
export default _default;
//# sourceMappingURL=TimezoneService.d.ts.map