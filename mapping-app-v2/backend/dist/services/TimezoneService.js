"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
class TimezoneService {
    constructor() {
        this.timezoneMap = new Map();
        this.initializeTimezones();
    }
    initializeTimezones() {
        // Common location to timezone mappings
        const mappings = [
            // US Timezones
            { location: "New York", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Los Angeles", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Chicago", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Denver", timezone: "America/Denver", utcOffset: "UTC-7", country: "USA" },
            { location: "San Francisco", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Boston", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Seattle", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Miami", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Atlanta", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Austin", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Dallas", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Houston", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Phoenix", timezone: "America/Phoenix", utcOffset: "UTC-7", country: "USA" },
            { location: "Las Vegas", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "San Antonio", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Portland", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Nashville", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Minneapolis", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Tampa", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            // Indian Timezones
            { location: "Bangalore", timezone: "Asia/Kolkata", utcOffset: "UTC+5:30", country: "India" },
            { location: "Mumbai", timezone: "Asia/Kolkata", utcOffset: "UTC+5:30", country: "India" },
            { location: "Delhi", timezone: "Asia/Kolkata", utcOffset: "UTC+5:30", country: "India" },
            { location: "Hyderabad", timezone: "Asia/Kolkata", utcOffset: "UTC+5:30", country: "India" },
            { location: "Chennai", timezone: "Asia/Kolkata", utcOffset: "UTC+5:30", country: "India" },
            { location: "Pune", timezone: "Asia/Kolkata", utcOffset: "UTC+5:30", country: "India" },
            { location: "Kolkata", timezone: "Asia/Kolkata", utcOffset: "UTC+5:30", country: "India" },
            // UK & Europe
            { location: "London", timezone: "Europe/London", utcOffset: "UTC+0", country: "UK" },
            { location: "Paris", timezone: "Europe/Paris", utcOffset: "UTC+1", country: "France" },
            { location: "Berlin", timezone: "Europe/Berlin", utcOffset: "UTC+1", country: "Germany" },
            { location: "Amsterdam", timezone: "Europe/Amsterdam", utcOffset: "UTC+1", country: "Netherlands" },
            // Asia
            { location: "Singapore", timezone: "Asia/Singapore", utcOffset: "UTC+8", country: "Singapore" },
            { location: "Tokyo", timezone: "Asia/Tokyo", utcOffset: "UTC+9", country: "Japan" },
            { location: "Sydney", timezone: "Australia/Sydney", utcOffset: "UTC+10", country: "Australia" },
        ];
        mappings.forEach((m) => {
            this.timezoneMap.set(m.location.toLowerCase(), m);
        });
    }
    getTimezoneByLocation(location) {
        const mapping = this.timezoneMap.get(location.toLowerCase());
        return mapping || null;
    }
    getAllTimezones() {
        return Array.from(this.timezoneMap.values());
    }
    /**
     * Convert a time from one timezone to another
     */
    convertTime(time, // HH:MM format
    fromTimezone, toTimezone) {
        try {
            // Using Intl API for timezone conversion
            const [hours, minutes] = time.split(":").map(Number);
            const now = new Date();
            now.setHours(hours, minutes, 0, 0);
            // Format in source timezone
            const sourceFormatter = new Intl.DateTimeFormat("en-US", {
                timeZone: fromTimezone,
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
            });
            const targetFormatter = new Intl.DateTimeFormat("en-US", {
                timeZone: toTimezone,
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
            });
            const targetTime = targetFormatter.format(now);
            return targetTime;
        }
        catch (error) {
            console.error("Error converting time:", error);
            return time; // Return original time on error
        }
    }
    /**
     * Get local time string in a specific timezone
     */
    getLocalTimeInTimezone(date, timezone) {
        try {
            const formatter = new Intl.DateTimeFormat("en-US", {
                timeZone: timezone,
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
            });
            return formatter.format(date);
        }
        catch (error) {
            console.error("Error formatting time:", error);
            return date.toLocaleString();
        }
    }
    /**
     * Check if a time is reasonable (not in night hours)
     */
    isReasonableHour(hour) {
        // Reasonable hours: 8 AM to 6 PM
        return hour >= 8 && hour < 18;
    }
    /**
     * Get orientation time adjusted for timezone
     */
    getOrientationTimeInLocalTimezone(baseHour, timezone) {
        const now = new Date();
        now.setHours(baseHour, 0, 0, 0);
        const formatter = new Intl.DateTimeFormat("en-US", {
            timeZone: timezone,
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        });
        return formatter.format(now);
    }
}
exports.default = new TimezoneService();
//# sourceMappingURL=TimezoneService.js.map