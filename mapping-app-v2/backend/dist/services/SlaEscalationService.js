"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SlaEscalationService = void 0;
const axios_1 = __importDefault(require("axios"));
class SlaEscalationService {
    /**
     * Check if SLA escalation should be triggered
     * Condition: Start Date - Today <= 5 days
     * @param startDate - Start date in ISO format or YYYY-MM-DD
     * @returns true if escalation should be triggered
     */
    static shouldEscalate(startDate) {
        try {
            const date = new Date(startDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const daysUntilStart = Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            const shouldEscalate = daysUntilStart <= 5 && daysUntilStart >= 0;
            console.log(`📋 SLA Check: Days until start = ${daysUntilStart}, Should escalate = ${shouldEscalate}`);
            return shouldEscalate;
        }
        catch (error) {
            console.error('❌ Error calculating SLA escalation:', error);
            return false;
        }
    }
    /**
     * Calculate days until start date
     */
    static calculateDaysUntilStart(startDate) {
        try {
            const date = new Date(startDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            return Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        }
        catch {
            return -1;
        }
    }
    /**
     * Escalate JIRA issue by setting Priority to Highest
     */
    static async escalateJiraIssue(issueKey) {
        try {
            const jiraBaseUrl = process.env.JIRA_BASE_URL;
            const jiraUserEmail = process.env.JIRA_USER_EMAIL;
            const jiraApiToken = process.env.JIRA_API_TOKEN;
            if (!jiraBaseUrl || !jiraUserEmail || !jiraApiToken) {
                console.warn('⚠️ JIRA credentials not configured, skipping escalation');
                return false;
            }
            const auth = Buffer.from(`${jiraUserEmail}:${jiraApiToken}`).toString('base64');
            // Update issue priority to Highest
            const response = await axios_1.default.put(`${jiraBaseUrl}/rest/api/3/issue/${issueKey}`, {
                fields: {
                    priority: {
                        name: 'Highest',
                    },
                },
            }, {
                headers: {
                    Authorization: `Basic ${auth}`,
                    'Content-Type': 'application/json',
                },
            });
            console.log(`✅ SLA Escalation: Issue ${issueKey} priority updated to Highest`);
            return true;
        }
        catch (error) {
            console.error(`❌ Failed to escalate JIRA issue ${issueKey}:`, error.response?.data || error.message);
            return false;
        }
    }
    /**
     * Send Teams notification for SLA escalation
     */
    static async notifyTeams(data) {
        try {
            const teamsWebhookUrl = process.env.TEAMS_WEBHOOK_URL;
            if (!teamsWebhookUrl) {
                console.warn('⚠️ Teams webhook URL not configured, skipping notification');
                return false;
            }
            const message = {};
            'MessageCard',
            ;
            'https://schema.org/extensions',
                summary;
            `🚨 SLA Escalation: ${data.issueSummary}`,
                themeColor;
            'FF0000',
                sections;
            [
                {
                    activityTitle: '🚨 SLA ESCALATION TRIGGERED',
                    activitySubtitle: `Start Date within 5 days`,
                    facts: [
                        {
                            name: 'Issue Key:',
                            value: data.issueKey,
                        },
                        {
                            name: 'Candidate:',
                            value: data.candidateName,
                        },
                        {
                            name: 'Position:',
                            value: data.jobTitle,
                        },
                        {
                            name: 'Start Date:',
                            value: data.startDate,
                        },
                        {
                            name: 'Days Until Start:',
                            value: String(data.daysUntilStart),
                        },
                        {
                            name: 'Action Taken:',
                            value: 'Priority set to Highest',
                        },
                    ],
                    markdown: true,
                },
                {
                    activityTitle: 'Contact Information',
                    facts: [
                        {
                            name: 'Candidate Email:',
                            value: data.candidateEmail,
                        },
                        {
                            name: 'Hiring Manager:',
                            value: data.hiringManagerEmail,
                        },
                    ],
                },
            ],
                potentialAction;
            [
                {
                    '@type': 'OpenUri',
                    name: 'View Issue in JIRA',
                    targets: [
                        {
                            os: 'default',
                            uri: `${process.env.JIRA_BASE_URL}/browse/${data.issueKey}`,
                        },
                    ],
                },
            ],
            ;
        }
        finally { }
        ;
        await axios_1.default.post(teamsWebhookUrl, message, {
            headers: {
                'Content-Type': 'application/json',
            },
            timeout: 5000,
        });
        console.log(`✅ Teams notification sent for SLA escalation: ${data.issueKey}`);
        return true;
    }
    catch(error) {
        console.error('❌ Failed to send Teams notification:', error.message);
        return false;
    }
}
exports.SlaEscalationService = SlaEscalationService;
async;
notifyEmail(recipientEmail, string, recipientName, string, data, SlaEscalationData);
Promise < boolean > {
    try: {
        // Email notification for IT/PX Ops team
        const: emailContent = `
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; }
              .header { background-color: #FF0000; color: white; padding: 20px; }
              .content { padding: 20px; }
              .detail { margin: 10px 0; }
              .label { font-weight: bold; }
              .alert { background-color: #FFE6E6; padding: 10px; border-left: 4px solid #FF0000; margin: 20px 0; }
            </style>
          </head>
          <body>
            <div class="header">
              <h2>🚨 SLA ESCALATION ALERT</h2>
              <p>Start Date within 5 days - Immediate Action Required</p>
            </div>
            <div class="content">
              <div class="alert">
                <p><strong>Escalation Triggered:</strong> Start date is within 5 days of today</p>
                <p><strong>Action Taken:</strong> JIRA issue priority set to <strong>Highest</strong></p>
              </div>

              <h3>Candidate Details</h3>
              <div class="detail"><span class="label">Name:</span> ${data.candidateName}</div>
              <div class="detail"><span class="label">Position:</span> ${data.jobTitle}</div>
              <div class="detail"><span class="label">Email:</span> ${data.candidateEmail}</div>
              <div class="detail"><span class="label">Hiring Manager:</span> ${data.hiringManagerEmail}</div>

              <h3>Timeline</h3>
              <div class="detail"><span class="label">Start Date:</span> ${data.startDate}</div>
              <div class="detail"><span class="label">Days Until Start:</span> ${data.daysUntilStart} days</div>

              <h3>JIRA Issue</h3>
              <div class="detail"><span class="label">Issue Key:</span> ${data.issueKey}</div>
              <div class="detail"><span class="label">Summary:</span> ${data.issueSummary}</div>

              <p style="margin-top: 30px; color: #666;">
                Please ensure all onboarding tasks are completed before the start date.
              </p>
            </div>
          </body>
        </html>
      `,
        // For now, we'll just log the email intent
        // In production, this would send via EmailService
        console, : .log(`📧 SLA Escalation email would be sent to: ${recipientEmail}`),
        console, : .log(`   Recipient: ${recipientName}`),
        console, : .log(`   Issue: ${data.issueKey} - ${data.issueSummary}`),
        return: true
    }, catch(error) {
        console.error('❌ Failed to send escalation email:', error.message);
        return false;
    }
};
async;
processEscalation(data, SlaEscalationData);
Promise < {
    escalated: boolean,
    jiraUpdated: boolean,
    notified: boolean
} > {
    console, : .log(`\n🔍 Processing SLA Escalation for: ${data.candidateName}`),
    const: result = {
        escalated: false,
        jiraUpdated: false,
        notified: false,
    },
    : .shouldEscalate(data.startDate)
};
{
    console.log(`⏸️ No escalation needed - start date is more than 5 days away`);
    return result;
}
console.log(`\n⚠️ SLA ESCALATION REQUIRED for ${data.candidateName}`);
result.escalated = true;
// Step 1: Escalate JIRA issue
console.log(`\n📝 Step 1: Escalating JIRA issue priority...`);
result.jiraUpdated = await this.escalateJiraIssue(data.issueKey);
// Step 2: Send notifications
console.log(`\n📬 Step 2: Sending notifications...`);
// Send Teams notification
const teamsNotified = await this.notifyTeams(data);
// Send email to IT/PX Ops team
const pxOpsEmail = process.env.PX_OPS_EMAIL || 'px-ops@company.com';
const emailNotified = await this.notifyEmail(pxOpsEmail, 'PX Ops Team', data);
result.notified = teamsNotified || emailNotified;
console.log(`\n✅ SLA Escalation Summary:`);
console.log(`   - Escalated: ${result.escalated}`);
console.log(`   - JIRA Updated: ${result.jiraUpdated}`);
console.log(`   - Notified: ${result.notified}`);
return result;
exports.default = SlaEscalationService;
//# sourceMappingURL=SlaEscalationService.js.map