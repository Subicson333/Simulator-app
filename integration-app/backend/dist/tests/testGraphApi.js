"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const identity_1 = require("@azure/identity");
const microsoft_graph_client_1 = require("@microsoft/microsoft-graph-client");
const azureTokenCredentials_1 = require("@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials");
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
// Load environment variables
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../../.env') });
// ========= CONFIG =========
const TENANT_ID = process.env.MS_GRAPH_TENANT_ID || '';
const CLIENT_ID = process.env.MS_GRAPH_CLIENT_ID || '';
const CLIENT_SECRET = process.env.MS_GRAPH_CLIENT_SECRET || '';
const SENDER_MAILBOX = process.env.PXOPS_CALENDAR_EMAIL || '';
const RECIPIENT_EMAIL = 'padmavarshini.balagururajan@qeagle.com'; // Test recipient
class GraphApiTester {
    constructor() {
        this.results = [];
        // Initialize Microsoft Graph Client
        const credential = new identity_1.ClientSecretCredential(TENANT_ID, CLIENT_ID, CLIENT_SECRET);
        const authProvider = new azureTokenCredentials_1.TokenCredentialAuthenticationProvider(credential, {
            scopes: ['https://graph.microsoft.com/.default']
        });
        this.client = microsoft_graph_client_1.Client.initWithMiddleware({ authProvider });
    }
    async validateConfig() {
        console.log('\n🔍 Validating Configuration...');
        console.log('─'.repeat(60));
        const checks = [
            { name: 'Tenant ID', value: TENANT_ID },
            { name: 'Client ID', value: CLIENT_ID },
            { name: 'Client Secret', value: CLIENT_SECRET },
            { name: 'Sender Mailbox', value: SENDER_MAILBOX },
            { name: 'Recipient Email', value: RECIPIENT_EMAIL }
        ];
        let isValid = true;
        for (const check of checks) {
            const status = check.value ? '✅' : '❌';
            console.log(`${status} ${check.name}: ${check.value ? '(configured)' : '(missing)'}`);
            if (!check.value)
                isValid = false;
        }
        console.log('─'.repeat(60));
        return isValid;
    }
    async testAuthentication() {
        console.log('\n🔐 Test 1: Authentication');
        console.log('─'.repeat(60));
        try {
            // For service principal auth, test by getting organization info instead of /me
            await this.client.api('/organization').select('displayName').get();
            this.results.push({
                name: 'Authentication',
                success: true,
                message: 'Successfully authenticated with Microsoft Graph'
            });
            console.log('✅ Authentication successful');
        }
        catch (error) {
            this.results.push({
                name: 'Authentication',
                success: false,
                message: error.message,
                details: error
            });
            console.log('❌ Authentication failed:', error.message);
        }
    }
    async testSendEmail() {
        console.log('\n📧 Test 2: Send Email');
        console.log('─'.repeat(60));
        try {
            const sendMailBody = {
                message: {
                    subject: 'Test Email from Node.js (Microsoft Graph)',
                    body: {
                        contentType: 'HTML',
                        content: '<p>Hello 👋<br>This email was sent using Microsoft Graph API from Node.js/TypeScript.</p>'
                    },
                    toRecipients: [
                        {
                            emailAddress: {
                                address: RECIPIENT_EMAIL
                            }
                        }
                    ]
                }
            };
            await this.client
                .api(`/users/${SENDER_MAILBOX}/sendMail`)
                .post(sendMailBody);
            this.results.push({
                name: 'Send Email',
                success: true,
                message: `Email sent successfully to ${RECIPIENT_EMAIL}`
            });
            console.log(`✅ Email sent successfully to ${RECIPIENT_EMAIL}`);
        }
        catch (error) {
            const errorMessage = error.message || 'Unknown error';
            const statusCode = error.statusCode || 'N/A';
            this.results.push({
                name: 'Send Email',
                success: false,
                message: errorMessage,
                details: { statusCode, error }
            });
            console.log(`❌ Failed to send email (${statusCode}):`, errorMessage);
            if (statusCode === 403) {
                console.log('   💡 Fix: Add "Mail.Send" permission in Azure Portal');
            }
            else if (statusCode === 404) {
                console.log(`   💡 Fix: Update PXOPS_CALENDAR_EMAIL to valid mailbox`);
            }
        }
    }
    async testReadCalendar() {
        console.log('\n📅 Test 3: Read Calendar Events');
        console.log('─'.repeat(60));
        try {
            const response = await this.client
                .api(`/users/${SENDER_MAILBOX}/calendar/events`)
                .top(5)
                .select('subject,start,end,isOnlineMeeting')
                .get();
            const events = response.value || [];
            this.results.push({
                name: 'Read Calendar',
                success: true,
                message: `Found ${events.length} calendar events`,
                details: events
            });
            console.log(`✅ Calendar accessible - Found ${events.length} events`);
            events.slice(0, 3).forEach((event) => {
                const startDate = event.start?.dateTime || 'N/A';
                console.log(`   - ${event.subject} (${startDate})`);
            });
        }
        catch (error) {
            const errorMessage = error.message || 'Unknown error';
            const statusCode = error.statusCode || 'N/A';
            this.results.push({
                name: 'Read Calendar',
                success: false,
                message: errorMessage,
                details: { statusCode, error }
            });
            console.log(`❌ Failed to read calendar (${statusCode}):`, errorMessage);
            if (statusCode === 403) {
                console.log('   💡 Fix: Add "Calendars.Read.Shared" permission in Azure Portal');
            }
            else if (statusCode === 404) {
                console.log(`   💡 Fix: Mailbox not found - Update PXOPS_CALENDAR_EMAIL`);
            }
        }
    }
    async testCreateEvent() {
        console.log('\n📆 Test 4: Create Calendar Event');
        console.log('─'.repeat(60));
        try {
            const event = {
                subject: 'Test Orientation Meeting (Node.js)',
                body: {
                    contentType: 'HTML',
                    content: 'This meeting was created automatically via Microsoft Graph API from Node.js.'
                },
                start: {
                    dateTime: '2026-02-10T10:00:00',
                    timeZone: 'Asia/Kolkata'
                },
                end: {
                    dateTime: '2026-02-10T11:00:00',
                    timeZone: 'Asia/Kolkata'
                },
                attendees: [
                    {
                        emailAddress: {
                            address: RECIPIENT_EMAIL
                        },
                        type: 'required'
                    }
                ],
                isOnlineMeeting: true,
                onlineMeetingProvider: 'teamsForBusiness'
            };
            const response = await this.client
                .api(`/users/${SENDER_MAILBOX}/events`)
                .post(event);
            this.results.push({
                name: 'Create Event',
                success: true,
                message: 'Calendar event created successfully',
                details: {
                    eventId: response.id,
                    teamsLink: response.onlineMeeting?.joinUrl
                }
            });
            console.log('✅ Calendar event created successfully');
            console.log(`   Event ID: ${response.id}`);
            console.log(`   Teams Link: ${response.onlineMeeting?.joinUrl || 'N/A'}`);
        }
        catch (error) {
            const errorMessage = error.message || 'Unknown error';
            const statusCode = error.statusCode || 'N/A';
            this.results.push({
                name: 'Create Event',
                success: false,
                message: errorMessage,
                details: { statusCode, error }
            });
            console.log(`❌ Failed to create event (${statusCode}):`, errorMessage);
            if (statusCode === 403) {
                console.log('   💡 Fix: Add "Calendars.ReadWrite.Shared" permission in Azure Portal');
            }
            else if (statusCode === 404) {
                console.log(`   💡 Fix: Mailbox not found - Update PXOPS_CALENDAR_EMAIL`);
            }
        }
    }
    async testFindOrientationSessions() {
        console.log('\n🎯 Test 5: Find Orientation Sessions');
        console.log('─'.repeat(60));
        try {
            const startDate = new Date().toISOString();
            const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
            const response = await this.client
                .api(`/users/${SENDER_MAILBOX}/calendar/calendarView`)
                .query({
                startDateTime: startDate,
                endDateTime: endDate,
                $filter: "contains(subject, 'Orientation') or contains(subject, 'Onboarding')",
                $select: 'subject,start,end,attendees,isOnlineMeeting,onlineMeeting',
                $top: 10
            })
                .get();
            const sessions = response.value || [];
            this.results.push({
                name: 'Find Orientation Sessions',
                success: true,
                message: `Found ${sessions.length} orientation sessions`,
                details: sessions
            });
            console.log(`✅ Found ${sessions.length} orientation sessions in next 30 days`);
            sessions.forEach((session) => {
                const startDate = session.start?.dateTime || 'N/A';
                const attendeeCount = session.attendees?.length || 0;
                console.log(`   - ${session.subject} (${startDate}) - ${attendeeCount} attendees`);
            });
            if (sessions.length === 0) {
                console.log('   💡 Tip: Create orientation events in Outlook with "Orientation" in the subject');
            }
        }
        catch (error) {
            const errorMessage = error.message || 'Unknown error';
            const statusCode = error.statusCode || 'N/A';
            this.results.push({
                name: 'Find Orientation Sessions',
                success: false,
                message: errorMessage,
                details: { statusCode, error }
            });
            console.log(`❌ Failed to find orientation sessions (${statusCode}):`, errorMessage);
        }
    }
    printSummary() {
        console.log('\n' + '='.repeat(60));
        console.log('📋 TEST SUMMARY');
        console.log('='.repeat(60));
        const passed = this.results.filter(r => r.success).length;
        const failed = this.results.filter(r => !r.success).length;
        const total = this.results.length;
        this.results.forEach(result => {
            const icon = result.success ? '✅' : '❌';
            console.log(`${icon} ${result.name}: ${result.message}`);
        });
        console.log('─'.repeat(60));
        console.log(`Total: ${total} | Passed: ${passed} | Failed: ${failed}`);
        console.log('='.repeat(60));
        if (failed === 0) {
            console.log('\n🎉 All tests passed! Your Azure AD app is configured correctly.');
            console.log('Next step: Use the Outlook Orientation feature in your app.');
        }
        else {
            console.log('\n⚠️  Some tests failed. Follow the fix suggestions above.');
            console.log('Common fixes:');
            console.log('  1. Add missing API permissions in Azure Portal');
            console.log('  2. Grant admin consent for all permissions');
            console.log('  3. Update PXOPS_CALENDAR_EMAIL to a valid mailbox');
            console.log('  4. Update RECIPIENT_EMAIL in this script to a valid user');
        }
        console.log('\n📚 Resources:');
        console.log('  - Azure Portal: https://portal.azure.com');
        console.log('  - Setup Guide: OUTLOOK_ORIENTATION_AZURE_SETUP.md');
        console.log('  - Graph API Docs: https://learn.microsoft.com/en-us/graph/api/overview');
    }
    async runAllTests() {
        console.log('\n🚀 Microsoft Graph API - Test Suite');
        console.log('='.repeat(60));
        // Validate configuration
        const isValid = await this.validateConfig();
        if (!isValid) {
            console.log('\n❌ Configuration incomplete. Please update .env file.');
            return;
        }
        // Run all tests
        await this.testAuthentication();
        await this.testSendEmail();
        await this.testReadCalendar();
        await this.testCreateEvent();
        await this.testFindOrientationSessions();
        // Print summary
        this.printSummary();
    }
}
// Run tests
const tester = new GraphApiTester();
tester.runAllTests().catch((error) => {
    console.error('\n💥 Fatal error:', error.message);
    process.exit(1);
});
//# sourceMappingURL=testGraphApi.js.map