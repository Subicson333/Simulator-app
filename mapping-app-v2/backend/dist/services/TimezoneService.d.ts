export interface TimezoneMapping {
    location: string;
    timezone: string;
    utcOffset: string;
    country: string;
}
declare class TimezoneService {
    private timezoneMap;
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
}
declare const _default: TimezoneService;
export default _default;
//# sourceMappingURL=TimezoneService.d.ts.map