/**
 * TIMEZONE-AWARE ORIENTATION SCHEDULING EXAMPLE
 *
 * This example demonstrates the complete flow of timezone-aware orientation scheduling
 * when mapping-app receives a Lever "Hired" event.
 *
 * IMPORTANT: This example is for documentation and testing purposes only.
 * The actual implementation is in the services and event handlers.
 */
/**
 * Example Lever "Hired" Event Payload
 *
 * This is what mapping-app receives from Lever via webhook/API when a candidate is hired.
 */
declare const exampleLeverHiredPayload: {
    eventType: string;
    timestamp: string;
    payload: {
        id: string;
        candidate: {
            id: string;
            firstName: string;
            lastName: string;
            workEmail: string;
            personalEmail: string;
            location: string;
            confirmedStartDate: string;
            timezone: undefined;
            hiringManager: string;
            hiringManagerEmail: string;
            phone: string;
            title: string;
        };
        status: string;
    };
};
/**
 * EXAMPLE 1: Complete Flow - San Francisco Candidate
 *
 * Demonstrates:
 * - Location → Timezone resolution
 * - Business hours normalization
 * - Timezone conversion from IST (server) to PT (candidate)
 */
declare function exampleSanFranciscoCandidate(): Promise<void>;
/**
 * EXAMPLE 2: Multiple US Timezones
 *
 * Demonstrates timezone resolution for different US cities
 */
declare function exampleMultipleTimezones(): Promise<void>;
/**
 * EXAMPLE 3: Business Hours Edge Cases
 *
 * Demonstrates business hours normalization for edge cases
 */
declare function exampleBusinessHoursEdgeCases(): void;
/**
 * EXAMPLE 4: Complete Integration Test
 *
 * Simulates the full hire event → orientation scheduling flow
 */
declare function exampleCompleteFlow(): Promise<void>;
/**
 * EXAMPLE 5: DST Handling
 *
 * Demonstrates automatic DST handling
 */
declare function exampleDSTHandling(): void;
/**
 * RUN ALL EXAMPLES
 */
declare function runAllExamples(): Promise<void>;
export { exampleLeverHiredPayload, exampleSanFranciscoCandidate, exampleMultipleTimezones, exampleBusinessHoursEdgeCases, exampleCompleteFlow, exampleDSTHandling, runAllExamples };
//# sourceMappingURL=timezone-aware-orientation-example.d.ts.map