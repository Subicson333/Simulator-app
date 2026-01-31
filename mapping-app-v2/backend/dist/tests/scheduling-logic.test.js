"use strict";
/**
 * Test Suite for 7-Day Orientation Email Scheduling Logic
 *
 * This file demonstrates how the scheduler handles different scenarios:
 * - Start date > 7 days away: Schedule for (start date - 7 days)
 * - Start date ≤ 7 days away: Send immediately
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.testScenarios = void 0;
exports.calculateSchedulingLogic = calculateSchedulingLogic;
exports.runTestScenarios = runTestScenarios;
exports.exampleUsage = exampleUsage;
/**
 * Test scenarios demonstrating the 7-day logic
 */
exports.testScenarios = [
    {
        name: "Scenario 1: Start date is 20 days away",
        today: "2026-04-01",
        startDate: "2026-04-21",
        expectedBehavior: "Schedule email for 7 days before start date",
        expectedEmailSendDate: "2026-04-14",
        expectedStatus: "pending",
        daysUntilStart: 20,
    },
    {
        name: "Scenario 2: Start date is 7 days away (boundary)",
        today: "2026-04-01",
        startDate: "2026-04-08",
        expectedBehavior: "Send email immediately",
        expectedEmailSendDate: "2026-04-01",
        expectedStatus: "ready",
        daysUntilStart: 7,
    },
    {
        name: "Scenario 3: Start date is 5 days away",
        today: "2026-04-01",
        startDate: "2026-04-06",
        expectedBehavior: "Send email immediately",
        expectedEmailSendDate: "2026-04-01",
        expectedStatus: "ready",
        daysUntilStart: 5,
    },
    {
        name: "Scenario 4: Start date is tomorrow",
        today: "2026-04-01",
        startDate: "2026-04-02",
        expectedBehavior: "Send email immediately",
        expectedEmailSendDate: "2026-04-01",
        expectedStatus: "ready",
        daysUntilStart: 1,
    },
    {
        name: "Scenario 5: Start date is 14 days away",
        today: "2026-04-01",
        startDate: "2026-04-15",
        expectedBehavior: "Schedule email for 7 days before start date",
        expectedEmailSendDate: "2026-04-08",
        expectedStatus: "pending",
        daysUntilStart: 14,
    },
    {
        name: "Scenario 6: Start date is 30 days away",
        today: "2026-04-01",
        startDate: "2026-05-01",
        expectedBehavior: "Schedule email for 7 days before start date",
        expectedEmailSendDate: "2026-04-24",
        expectedStatus: "pending",
        daysUntilStart: 30,
    },
];
/**
 * Calculate scheduling logic for testing
 */
function calculateSchedulingLogic(today, startDate) {
    // Parse dates as UTC to avoid timezone issues
    const todayDate = new Date(today + 'T00:00:00Z');
    const startDateObj = new Date(startDate + 'T00:00:00Z');
    const daysUntilStart = Math.ceil((startDateObj.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24));
    const shouldSendImmediately = daysUntilStart <= 7;
    let emailSendDate;
    if (shouldSendImmediately) {
        emailSendDate = todayDate;
    }
    else {
        emailSendDate = new Date(startDateObj);
        emailSendDate.setDate(emailSendDate.getDate() - 7);
    }
    return {
        daysUntilStart,
        shouldSendImmediately,
        emailSendDate: emailSendDate.toISOString().split("T")[0],
        status: shouldSendImmediately ? "ready" : "pending",
    };
}
/**
 * Run all test scenarios and display results
 */
function runTestScenarios() {
    console.log("\n" + "=".repeat(80));
    console.log("📋 ORIENTATION EMAIL SCHEDULING - 7-DAY LOGIC TEST SUITE");
    console.log("=".repeat(80) + "\n");
    exports.testScenarios.forEach((scenario, index) => {
        console.log(`\n🧪 Test ${index + 1}: ${scenario.name}`);
        console.log("-".repeat(80));
        console.log(`📅 Today:            ${scenario.today}`);
        console.log(`📅 Start Date:       ${scenario.startDate}`);
        console.log(`⏱️  Days Until Start: ${scenario.daysUntilStart} days`);
        const result = calculateSchedulingLogic(scenario.today, scenario.startDate);
        console.log(`\n📊 Expected Behavior:`);
        console.log(`   ${scenario.expectedBehavior}`);
        console.log(`   Email Send Date: ${scenario.expectedEmailSendDate}`);
        console.log(`   Status: ${scenario.expectedStatus}`);
        console.log(`\n✅ Actual Result:`);
        console.log(`   Email Send Date: ${result.emailSendDate}`);
        console.log(`   Status: ${result.status}`);
        console.log(`   Send Immediately: ${result.shouldSendImmediately ? "YES" : "NO"}`);
        const passed = result.emailSendDate === scenario.expectedEmailSendDate &&
            result.status === scenario.expectedStatus;
        console.log(`\n${passed ? "✅ PASS" : "❌ FAIL"}`);
    });
    console.log("\n" + "=".repeat(80));
    console.log("✅ Test suite completed");
    console.log("=".repeat(80) + "\n");
}
/**
 * Example: How to use in your code
 */
function exampleUsage() {
    console.log("\n📝 Example Usage:\n");
    const today = "2026-04-01";
    const startDate1 = "2026-04-20"; // 19 days away
    const startDate2 = "2026-04-05"; // 4 days away
    console.log("Example 1: Start date is 19 days away");
    const result1 = calculateSchedulingLogic(today, startDate1);
    console.log(`   → Email will be scheduled for: ${result1.emailSendDate}`);
    console.log(`   → Status: ${result1.status}`);
    console.log(`   → Send immediately: ${result1.shouldSendImmediately ? "YES" : "NO"}\n`);
    console.log("Example 2: Start date is 4 days away");
    const result2 = calculateSchedulingLogic(today, startDate2);
    console.log(`   → Email will be sent: ${result2.emailSendDate}`);
    console.log(`   → Status: ${result2.status}`);
    console.log(`   → Send immediately: ${result2.shouldSendImmediately ? "YES" : "NO"}\n`);
}
// Export for testing
exports.default = {
    testScenarios: exports.testScenarios,
    calculateSchedulingLogic,
    runTestScenarios,
    exampleUsage,
};
//# sourceMappingURL=scheduling-logic.test.js.map