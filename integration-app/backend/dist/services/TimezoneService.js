"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
class TimezoneService {
    constructor() {
        this.timezoneMap = new Map();
        this.GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search";
        this.initializeTimezones();
    }
    initializeTimezones() {
        // Common location to timezone mappings
        const mappings = [
            // US EASTERN TIME (UTC-5/-4)
            { location: "New York", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "New York, NY", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Boston", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Boston, MA", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Miami", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Miami, FL", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Atlanta", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Atlanta, GA", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Philadelphia", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Philadelphia, PA", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Washington", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Washington, DC", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Tampa", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Tampa, FL", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Orlando", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Orlando, FL", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Charlotte", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Charlotte, NC", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Detroit", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            { location: "Detroit, MI", timezone: "America/New_York", utcOffset: "UTC-5", country: "USA" },
            // US CENTRAL TIME (UTC-6/-5)
            { location: "Chicago", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Chicago, IL", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Austin", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Austin, TX", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Dallas", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Dallas, TX", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Houston", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Houston, TX", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "San Antonio", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "San Antonio, TX", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Nashville", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Nashville, TN", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Minneapolis", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Minneapolis, MN", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Milwaukee", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Milwaukee, WI", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Kansas City", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "Kansas City, MO", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "New Orleans", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            { location: "New Orleans, LA", timezone: "America/Chicago", utcOffset: "UTC-6", country: "USA" },
            // US MOUNTAIN TIME (UTC-7/-6)
            { location: "Denver", timezone: "America/Denver", utcOffset: "UTC-7", country: "USA" },
            { location: "Denver, CO", timezone: "America/Denver", utcOffset: "UTC-7", country: "USA" },
            { location: "Salt Lake City", timezone: "America/Denver", utcOffset: "UTC-7", country: "USA" },
            { location: "Salt Lake City, UT", timezone: "America/Denver", utcOffset: "UTC-7", country: "USA" },
            { location: "Albuquerque", timezone: "America/Denver", utcOffset: "UTC-7", country: "USA" },
            { location: "Albuquerque, NM", timezone: "America/Denver", utcOffset: "UTC-7", country: "USA" },
            { location: "Boise", timezone: "America/Denver", utcOffset: "UTC-7", country: "USA" },
            { location: "Boise, ID", timezone: "America/Denver", utcOffset: "UTC-7", country: "USA" },
            { location: "Phoenix", timezone: "America/Phoenix", utcOffset: "UTC-7", country: "USA" },
            { location: "Phoenix, AZ", timezone: "America/Phoenix", utcOffset: "UTC-7", country: "USA" },
            // US PACIFIC TIME (UTC-8/-7)
            { location: "Los Angeles", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Los Angeles, CA", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "San Francisco", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "San Francisco, CA", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "San Jose", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "San Jose, CA", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Seattle", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Seattle, WA", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Portland", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Portland, OR", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "San Diego", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "San Diego, CA", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Sacramento", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Sacramento, CA", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Las Vegas", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
            { location: "Las Vegas, NV", timezone: "America/Los_Angeles", utcOffset: "UTC-8", country: "USA" },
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
        const normalized = location.toLowerCase().trim();
        // Try exact match first
        let mapping = this.timezoneMap.get(normalized);
        if (mapping)
            return mapping;
        // Try matching just the city name (before comma)
        const cityOnly = normalized.split(',')[0].trim();
        if (cityOnly !== normalized) {
            mapping = this.timezoneMap.get(cityOnly);
            if (mapping)
                return mapping;
        }
        // Try partial matching (for cases like "Denver, Colorado" when we have "Denver, CO")
        for (const [key, value] of this.timezoneMap.entries()) {
            // Match if the city name matches
            const keyCity = key.split(',')[0].trim();
            if (keyCity === cityOnly) {
                return value;
            }
        }
        return null;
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
    async getTimezoneFromLocation(location) {
        if (!location || location.trim() === '') {
            console.warn('⚠️ Empty location provided to getTimezoneFromLocation');
            return null;
        }
        const normalizedLocation = location.trim();
        console.log(`🌍 Resolving timezone for location: "${normalizedLocation}"`);
        // Step 1: Check cache
        const cached = this.getTimezoneByLocation(normalizedLocation);
        if (cached) {
            console.log(`   ✅ Cache hit: ${cached.timezone}`);
            return cached.timezone;
        }
        // Step 2: Call geocoding API
        try {
            console.log(`   🔍 Querying geocoding API...`);
            const response = await axios_1.default.get(this.GEOCODING_API, {
                params: {
                    name: normalizedLocation,
                    count: 1,
                    language: 'en',
                    format: 'json'
                },
                timeout: 5000
            });
            if (response.data.results && response.data.results.length > 0) {
                const result = response.data.results[0];
                const timezone = result.timezone;
                console.log(`   ✅ Geocoding API result: ${timezone}`);
                console.log(`      City: ${result.name}, Country: ${result.country || 'Unknown'}`);
                // Step 3: Cache the result
                this.timezoneMap.set(normalizedLocation.toLowerCase(), {
                    location: normalizedLocation,
                    timezone: timezone,
                    utcOffset: 'Dynamic', // Will be calculated by Intl API
                    country: result.country || 'Unknown'
                });
                return timezone;
            }
            else {
                console.warn(`   ⚠️ No results from geocoding API for: "${normalizedLocation}"`);
                return null;
            }
        }
        catch (error) {
            console.error(`   ❌ Geocoding API error:`, error.message);
            return null;
        }
    }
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
    convertToLocalTime(dateTime, targetTimezone) {
        try {
            console.log(`🔄 Converting time to timezone: ${targetTimezone}`);
            console.log(`   Input: ${dateTime.toISOString()}`);
            // Use Intl API to format in target timezone
            const formatter = new Intl.DateTimeFormat('en-US', {
                timeZone: targetTimezone,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            });
            const parts = formatter.formatToParts(dateTime);
            const partsMap = {};
            parts.forEach(part => {
                if (part.type !== 'literal') {
                    partsMap[part.type] = part.value;
                }
            });
            // Construct local date in target timezone
            const localDate = new Date(parseInt(partsMap.year), parseInt(partsMap.month) - 1, parseInt(partsMap.day), parseInt(partsMap.hour), parseInt(partsMap.minute), parseInt(partsMap.second));
            console.log(`   Output: ${localDate.toISOString()} (${targetTimezone})`);
            return localDate;
        }
        catch (error) {
            console.error(`❌ Error converting time:`, error.message);
            // Return original date on error
            return dateTime;
        }
    }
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
    normalizeToBusinessHours(localDateTime) {
        console.log(`⏰ Normalizing to business hours...`);
        console.log(`   Input: ${localDateTime.toLocaleString()}`);
        const normalized = new Date(localDateTime);
        const hour = normalized.getHours();
        const day = normalized.getDay(); // 0 = Sunday, 6 = Saturday
        // Handle weekends
        if (day === 0) {
            // Sunday → Monday 9 AM
            console.log(`   📅 Sunday detected → shifting to Monday 9:00 AM`);
            normalized.setDate(normalized.getDate() + 1);
            normalized.setHours(9, 0, 0, 0);
        }
        else if (day === 6) {
            // Saturday → Monday 9 AM
            console.log(`   📅 Saturday detected → shifting to Monday 9:00 AM`);
            normalized.setDate(normalized.getDate() + 2);
            normalized.setHours(9, 0, 0, 0);
        }
        else {
            // Weekday - check hours
            if (hour < 9) {
                // Before 9 AM → shift to 9 AM same day
                console.log(`   🌅 Before 9 AM → shifting to 9:00 AM same day`);
                normalized.setHours(9, 0, 0, 0);
            }
            else if (hour >= 17) {
                // After 5 PM → shift to 9 AM next business day
                console.log(`   🌆 After 5 PM → shifting to 9:00 AM next business day`);
                normalized.setDate(normalized.getDate() + 1);
                // Check if next day is weekend
                const nextDay = normalized.getDay();
                if (nextDay === 6) {
                    // Friday after 5 PM → Monday 9 AM
                    normalized.setDate(normalized.getDate() + 2);
                }
                else if (nextDay === 0) {
                    // Saturday (shouldn't happen) → Monday 9 AM
                    normalized.setDate(normalized.getDate() + 1);
                }
                normalized.setHours(9, 0, 0, 0);
            }
            else {
                console.log(`   ✅ Already within business hours (9 AM - 5 PM)`);
            }
        }
        console.log(`   Output: ${normalized.toLocaleString()}`);
        return normalized;
    }
    /**
     * Calculate schedule trigger time for orientation
     * Typically 7 days before start date, adjusted to business hours
     *
     * @param startDate Candidate's start date (YYYY-MM-DD)
     * @param timezone Candidate's IANA timezone
     * @param advanceDays Days before start date to schedule (default: 7)
     * @returns Adjusted schedule trigger time
     */
    calculateScheduleTriggerTime(startDate, timezone, advanceDays = 7) {
        console.log(`\n📅 Calculating schedule trigger time...`);
        console.log(`   Start Date: ${startDate}`);
        console.log(`   Timezone: ${timezone}`);
        console.log(`   Advance Days: ${advanceDays}`);
        // Parse start date
        const start = new Date(startDate);
        // Calculate orientation date (N days before start)
        const orientationDate = new Date(start);
        orientationDate.setDate(orientationDate.getDate() - advanceDays);
        // Set to 9 AM in candidate's timezone
        orientationDate.setHours(9, 0, 0, 0);
        console.log(`   Raw Orientation Date: ${orientationDate.toISOString()}`);
        // Normalize to business hours
        const normalizedDate = this.normalizeToBusinessHours(orientationDate);
        console.log(`   ✅ Final Trigger Time: ${normalizedDate.toISOString()}`);
        return normalizedDate;
    }
}
exports.default = new TimezoneService();
//# sourceMappingURL=TimezoneService.js.map