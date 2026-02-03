/**
 * Test Suite for 7-Day Orientation Email Scheduling Logic
 *
 * This file demonstrates how the scheduler handles different scenarios:
 * - Start date > 7 days away: Schedule for (start date - 7 days)
 * - Start date ≤ 7 days away: Send immediately
 */
interface TestScenario {
    name: string;
    today: string;
    startDate: string;
    expectedBehavior: string;
    expectedEmailSendDate: string;
    expectedStatus: "pending" | "ready";
    daysUntilStart: number;
}
/**
 * Test scenarios demonstrating the 7-day logic
 */
export declare const testScenarios: TestScenario[];
/**
 * Calculate scheduling logic for testing
 */
export declare function calculateSchedulingLogic(today: string, startDate: string): {
    daysUntilStart: number;
    shouldSendImmediately: boolean;
    emailSendDate: string;
    status: "pending" | "ready";
};
/**
 * Run all test scenarios and display results
 */
export declare function runTestScenarios(): void;
/**
 * Example: How to use in your code
 */
export declare function exampleUsage(): void;
declare const _default: {
    testScenarios: TestScenario[];
    calculateSchedulingLogic: typeof calculateSchedulingLogic;
    runTestScenarios: typeof runTestScenarios;
    exampleUsage: typeof exampleUsage;
};
export default _default;
//# sourceMappingURL=scheduling-logic.test.d.ts.map