"use strict";
/**
 * TIMEZONE-AWARE ORIENTATION SCHEDULING EXAMPLE
 *
 * This example demonstrates the complete flow of timezone-aware orientation scheduling
 * when mapping-app receives a Lever "Hired" event.
 *
 * IMPORTANT: This example is for documentation and testing purposes only.
 * The actual implementation is in the services and event handlers.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.exampleLeverHiredPayload = void 0;
exports.exampleSanFranciscoCandidate = exampleSanFranciscoCandidate;
exports.exampleMultipleTimezones = exampleMultipleTimezones;
exports.exampleBusinessHoursEdgeCases = exampleBusinessHoursEdgeCases;
exports.exampleCompleteFlow = exampleCompleteFlow;
exports.exampleDSTHandling = exampleDSTHandling;
exports.runAllExamples = runAllExamples;
const TimezoneService_1 = __importDefault(require("../services/TimezoneService"));
/**
 * Example Lever "Hired" Event Payload
 *
 * This is what mapping-app receives from Lever via webhook/API when a candidate is hired.
 */
const exampleLeverHiredPayload = {
    eventType: 'LEVER_HIRED',
    timestamp: '2026-02-02T14:30:00Z',
    payload: {
        id: 'lever-candidate-12345',
        candidate: {
            id: 'candidate-12345',
            firstName: 'Jane',
            lastName: 'Smith',
            workEmail: 'jane.smith@company.com',
            personalEmail: 'jane.smith@gmail.com',
            // LOCATION - Various formats Lever might provide
            location: 'San Francisco, CA', // String format
            // OR: location: { name: 'San Francisco Office' } // Object format
            // START DATE
            confirmedStartDate: '2026-02-17', // YYYY-MM-DD format
            // OPTIONAL: Timezone may be provided directly
            timezone: undefined, // Will be resolved from location if not provided
            // Hiring Manager
            hiringManager: 'John Doe',
            hiringManagerEmail: 'john.doe@company.com',
            // Other fields
            phone: '+1-555-0123',
            title: 'Software Engineer',
        },
        status: 'Hired'
    }
};
exports.exampleLeverHiredPayload = exampleLeverHiredPayload;
/**
 * EXAMPLE 1: Complete Flow - San Francisco Candidate
 *
 * Demonstrates:
 * - Location → Timezone resolution
 * - Business hours normalization
 * - Timezone conversion from IST (server) to PT (candidate)
 */
async function exampleSanFranciscoCandidate() {
    console.log('\n' + '='.repeat(80));
    console.log('EXAMPLE 1: San Francisco Candidate');
    console.log('='.repeat(80));
    const candidate = exampleLeverHiredPayload.payload.candidate;
    console.log('\n📥 RECEIVED LEVER HIRED EVENT:');
    console.log(JSON.stringify(exampleLeverHiredPayload, null, 2));
    // Step 1: Extract data from Lever payload
    console.log('\n\n📋 STEP 1: Extract Candidate Data');
    console.log('   Name:', `${candidate.firstName} ${candidate.lastName}`);
    console.log('   Location:', candidate.location);
    console.log('   Start Date:', candidate.confirmedStartDate);
    console.log('   Email:', candidate.workEmail);
    // Step 2: Resolve timezone from location
    console.log('\n\n🌍 STEP 2: Resolve Timezone from Location');
    const timezone = await TimezoneService_1.default.getTimezoneFromLocation(candidate.location);
    if (timezone) {
        console.log('   ✅ Resolved Timezone:', timezone);
    }
    else {
        console.log('   ❌ Could not resolve timezone, using default');
    }
    // Step 3: Calculate orientation date (7 days before start)
    console.log('\n\n📅 STEP 3: Calculate Orientation Date');
    const startDate = new Date(candidate.confirmedStartDate);
    const orientationDate = new Date(startDate);
    orientationDate.setDate(orientationDate.getDate() - 7);
    orientationDate.setHours(9, 0, 0, 0); // 9 AM
    console.log('   Start Date:', startDate.toISOString().split('T')[0]);
    console.log('   Raw Orientation Date (9 AM):', orientationDate.toISOString());
    // Step 4: Convert to candidate's local time
    console.log('\n\n🔄 STEP 4: Convert to Candidate Local Time');
    if (timezone) {
        const localDateTime = TimezoneService_1.default.convertToLocalTime(orientationDate, timezone);
        console.log('   Server Time (IST):', orientationDate.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
        console.log('   Candidate Local Time:', localDateTime.toLocaleString('en-US', { timeZone: timezone }));
        console.log('   Timezone:', timezone);
        // Step 5: Normalize to business hours
        console.log('\n\n⏰ STEP 5: Normalize to Business Hours (9 AM - 5 PM)');
        const normalizedDateTime = TimezoneService_1.default.normalizeToBusinessHours(localDateTime);
        console.log('   Input:', localDateTime.toLocaleString('en-US', { timeZone: timezone }));
        console.log('   Normalized:', normalizedDateTime.toLocaleString('en-US', { timeZone: timezone }));
        console.log('   Hour:', normalizedDateTime.getHours());
        console.log('   Is Business Day:', normalizedDateTime.getDay() >= 1 && normalizedDateTime.getDay() <= 5);
    }
    console.log('\n\n✅ STEP 6: Schedule Orientation (Mock)');
    console.log('   Orientation emails and calendar invites will be sent at:');
    console.log('   ' + orientationDate.toLocaleString('en-US', { timeZone: timezone || 'America/Los_Angeles' }));
    console.log('   (' + (timezone || 'America/Los_Angeles') + ')');
}
/**
 * EXAMPLE 2: Multiple US Timezones
 *
 * Demonstrates timezone resolution for different US cities
 */
async function exampleMultipleTimezones() {
    console.log('\n' + '='.repeat(80));
    console.log('EXAMPLE 2: Multiple US Timezones');
    console.log('='.repeat(80));
    const testLocations = [
        { city: 'San Francisco, CA', expectedTz: 'America/Los_Angeles' },
        { city: 'Chicago, IL', expectedTz: 'America/Chicago' },
        { city: 'New York, NY', expectedTz: 'America/New_York' },
        { city: 'Denver, CO', expectedTz: 'America/Denver' },
        { city: 'Seattle, WA', expectedTz: 'America/Los_Angeles' },
    ];
    console.log('\n📍 Resolving Timezones for Multiple Locations:\n');
    for (const loc of testLocations) {
        const resolved = await TimezoneService_1.default.getTimezoneFromLocation(loc.city);
        const match = resolved === loc.expectedTz ? '✅' : '⚠️';
        console.log(`${match} ${loc.city.padEnd(25)} → ${resolved || 'FAILED'}`);
    }
}
/**
 * EXAMPLE 3: Business Hours Edge Cases
 *
 * Demonstrates business hours normalization for edge cases
 */
function exampleBusinessHoursEdgeCases() {
    console.log('\n' + '='.repeat(80));
    console.log('EXAMPLE 3: Business Hours Edge Cases');
    console.log('='.repeat(80));
    const testCases = [
        { name: 'Before 9 AM (7:30 AM)', date: new Date('2026-02-10T07:30:00') },
        { name: 'Within hours (2 PM)', date: new Date('2026-02-10T14:00:00') },
        { name: 'After 5 PM (6:30 PM)', date: new Date('2026-02-10T18:30:00') },
        { name: 'Saturday morning', date: new Date('2026-02-08T10:00:00') }, // Feb 8, 2026 is Saturday
        { name: 'Sunday afternoon', date: new Date('2026-02-09T14:00:00') }, // Feb 9, 2026 is Sunday
    ];
    console.log('\n⏰ Normalizing Different Times:\n');
    testCases.forEach(tc => {
        const normalized = TimezoneService_1.default.normalizeToBusinessHours(tc.date);
        const input = tc.date.toLocaleString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        const output = normalized.toLocaleString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        console.log(`${tc.name.padEnd(25)}`);
        console.log(`   Input:  ${input}`);
        console.log(`   Output: ${output}\n`);
    });
}
/**
 * EXAMPLE 4: Complete Integration Test
 *
 * Simulates the full hire event → orientation scheduling flow
 */
async function exampleCompleteFlow() {
    console.log('\n' + '='.repeat(80));
    console.log('EXAMPLE 4: Complete Integration Flow');
    console.log('='.repeat(80));
    // Simulate Lever hire event for Chicago candidate
    const chicagoCandidate = {
        id: 'candidate-67890',
        firstName: 'Robert',
        lastName: 'Johnson',
        email: 'robert.johnson@company.com',
        startDate: '2026-02-24', // Monday, Feb 24, 2026
        location: 'Chicago, IL',
        timezone: undefined, // Will be resolved
    };
    console.log('\n📨 Simulating Lever Hired Event for Chicago Candidate');
    console.log(JSON.stringify(chicagoCandidate, null, 2));
    console.log('\n\n🎯 CALLING: handleLeverHiredEvent()');
    console.log('   (This would be triggered by webhook in production)');
    // This simulates what happens in routes/events.ts
    console.log('\n   → Extracting: location, startDate, email');
    console.log(`      Location: ${chicagoCandidate.location}`);
    console.log(`      Start Date: ${chicagoCandidate.startDate}`);
    console.log(`      Email: ${chicagoCandidate.email}`);
    console.log('\n   → CALLING: getTimezoneFromLocation()');
    const timezone = await TimezoneService_1.default.getTimezoneFromLocation(chicagoCandidate.location);
    console.log(`      Result: ${timezone}`);
    if (timezone) {
        console.log('\n   → CALLING: calculateScheduleTriggerTime()');
        const triggerTime = TimezoneService_1.default.calculateScheduleTriggerTime(chicagoCandidate.startDate, timezone, 7 // 7 days before start
        );
        console.log(`      Trigger Time: ${triggerTime.toISOString()}`);
        console.log(`      Local Time: ${triggerTime.toLocaleString('en-US', { timeZone: timezone })}`);
        console.log(`      Hour: ${triggerTime.getHours()} (should be 9 AM)`);
        console.log('\n   → CALLING: scheduleOrientation()');
        console.log('      This would schedule:');
        console.log('      - Orientation email');
        console.log('      - Calendar invite');
        console.log('      - Teams meeting link');
        console.log(`      All to be sent at: ${triggerTime.toLocaleString('en-US', { timeZone: timezone })} ${timezone}`);
    }
    console.log('\n✅ Flow Complete!');
    console.log('   Candidate will receive orientation during their local business hours.');
}
/**
 * EXAMPLE 5: DST Handling
 *
 * Demonstrates automatic DST handling
 */
function exampleDSTHandling() {
    console.log('\n' + '='.repeat(80));
    console.log('EXAMPLE 5: DST (Daylight Saving Time) Handling');
    console.log('='.repeat(80));
    console.log('\n🕐 DST Transitions in 2026:');
    console.log('   Spring Forward: March 8, 2026 (2:00 AM → 3:00 AM)');
    console.log('   Fall Back: November 1, 2026 (2:00 AM → 1:00 AM)');
    const testDates = [
        { desc: 'Before DST (Feb)', date: new Date('2026-02-15T09:00:00Z'), tz: 'America/Los_Angeles' },
        { desc: 'After Spring DST (Apr)', date: new Date('2026-04-15T09:00:00Z'), tz: 'America/Los_Angeles' },
    ];
    console.log('\n📅 Same UTC time, different local times due to DST:\n');
    testDates.forEach(td => {
        const local = td.date.toLocaleString('en-US', {
            timeZone: td.tz,
            hour: '2-digit',
            minute: '2-digit',
            timeZoneName: 'short'
        });
        console.log(`${td.desc.padEnd(25)} ${td.date.toISOString()} → ${local}`);
    });
    console.log('\n✅ Intl API automatically handles DST - no manual offset calculation needed!');
}
/**
 * RUN ALL EXAMPLES
 */
async function runAllExamples() {
    console.log('\n\n');
    console.log('╔' + '═'.repeat(78) + '╗');
    console.log('║' + ' '.repeat(15) + 'TIMEZONE-AWARE ORIENTATION SCHEDULING' + ' '.repeat(26) + '║');
    console.log('║' + ' '.repeat(30) + 'EXAMPLES & TESTS' + ' '.repeat(33) + '║');
    console.log('╚' + '═'.repeat(78) + '╝');
    try {
        await exampleSanFranciscoCandidate();
        await exampleMultipleTimezones();
        exampleBusinessHoursEdgeCases();
        await exampleCompleteFlow();
        exampleDSTHandling();
        console.log('\n\n' + '='.repeat(80));
        console.log('✅ ALL EXAMPLES COMPLETED SUCCESSFULLY');
        console.log('='.repeat(80) + '\n');
    }
    catch (error) {
        console.error('\n\n❌ ERROR:', error.message);
        console.error(error.stack);
    }
}
// Run examples if executed directly
if (require.main === module) {
    runAllExamples();
}
//# sourceMappingURL=timezone-aware-orientation-example.js.map