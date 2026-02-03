"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const microsoft_graph_client_1 = require("@microsoft/microsoft-graph-client");
const identity_1 = require("@azure/identity");
const EmailHistoryService_1 = __importDefault(require("./EmailHistoryService"));
const EmailTemplateService_1 = __importDefault(require("./EmailTemplateService"));
const msGraph_config_1 = require("../config/msGraph.config");
class EmailService {
    constructor() {
        this.initialized = false;
        this.initializeGraphClient();
    }
    /**
     * Initialize Microsoft Graph client for sending emails
     */
    async initializeGraphClient() {
        if (EmailService.graphClient) {
            this.initialized = true;
            return;
        }
        if (!(0, msGraph_config_1.isMsGraphConfigured)()) {
            console.error("❌ Microsoft Graph API is not configured. Please set MS_GRAPH_* environment variables.");
            this.initialized = false;
            return;
        }
        const config = (0, msGraph_config_1.getMsGraphConfig)();
        try {
            console.log('🔐 Initializing Email Service with Microsoft Graph...');
            // Create Azure AD client credentials
            EmailService.credential = new identity_1.ClientSecretCredential(config.tenantId, config.clientId, config.clientSecret);
            // Initialize Graph client with token credential
            EmailService.graphClient = microsoft_graph_client_1.Client.initWithMiddleware({
                authProvider: {
                    getAccessToken: async () => {
                        const tokenResponse = await EmailService.credential.getToken(config.scopes);
                        return tokenResponse.token;
                    }
                }
            });
            this.initialized = true;
            console.log("✅ Email service initialized successfully with Microsoft Graph");
        }
        catch (error) {
            console.error("❌ Email service failed to initialize:", error.message);
            this.initialized = false;
        }
    }
    async sendEmail(options) {
        const emailRecord = EmailHistoryService_1.default.logEmail({
            recipientName: options.recipientName,
            recipientEmail: options.to,
            purpose: options.purpose,
            sentAt: new Date().toISOString(),
            status: "pending",
            candidateId: options.candidateId,
            candidateName: options.candidateName,
            orientation_date: options.orientation_date,
            orientation_time: options.orientation_time,
            subject: options.subject,
        });
        try {
            if (!this.initialized || !EmailService.graphClient) {
                throw new Error("Email service not initialized - Microsoft Graph client not available");
            }
            const config = (0, msGraph_config_1.getMsGraphConfig)();
            const senderEmail = config.pxOpsCalendarEmail;
            // Prepare email message for Microsoft Graph API
            const message = {
                subject: options.subject,
                body: {
                    contentType: "HTML",
                    content: options.html,
                },
                toRecipients: [
                    {
                        emailAddress: {
                            address: options.to,
                            name: options.recipientName,
                        },
                    },
                ],
            };
            // Add attachments if provided
            if (options.attachments && options.attachments.length > 0) {
                message.attachments = options.attachments.map((att) => ({
                    "@odata.type": "#microsoft.graph.fileAttachment",
                    name: att.filename,
                    contentType: att.contentType || "application/octet-stream",
                    contentBytes: Buffer.from(att.content).toString('base64'),
                }));
            }
            // Send email using Microsoft Graph API
            console.log(`📧 Sending email via Microsoft Graph from ${senderEmail} to ${options.to}...`);
            await EmailService.graphClient
                .api(`/users/${senderEmail}/sendMail`)
                .post({
                message: message,
                saveToSentItems: true,
            });
            // Update status to sent
            EmailHistoryService_1.default.updateStatus(emailRecord.id, "sent");
            console.log(`✅ Email sent to ${options.to} via Microsoft Graph`);
            return {
                ...emailRecord,
                status: "sent",
            };
        }
        catch (error) {
            const errorMessage = error.message || "Unknown error";
            EmailHistoryService_1.default.updateStatus(emailRecord.id, "failed", errorMessage);
            console.error(`❌ Failed to send email to ${options.to}:`, errorMessage);
            if (error.body) {
                console.error(`   Error details:`, JSON.stringify(error.body, null, 2));
            }
            return {
                ...emailRecord,
                status: "failed",
                error: errorMessage,
            };
        }
    }
    /**
     * Send orientation email to candidate
     */
    async sendOrientationEmail(candidateEmail, candidateName, candidateId, orientationDate, orientationTime, companyName = "Our Company", hrName = "HR Team", hrEmail = "subicson.manickam@qeagle.com", timezone = "IST", calendarInviteIcs, teamsLink) {
        // Load template dynamically from EmailTemplateService
        const rendered = EmailTemplateService_1.default.renderTemplate("orientation_invite", {
            candidateName,
            orientationDate,
            orientationTime,
            timezone,
            teamsLink, // Pass Teams link to template
        });
        const attachments = [];
        if (calendarInviteIcs) {
            attachments.push({
                filename: "orientation-invite.ics",
                content: calendarInviteIcs,
                contentType: "text/calendar; method=REQUEST",
            });
        }
        return this.sendEmail({
            to: candidateEmail,
            recipientName: candidateName,
            subject: rendered.subject,
            html: rendered.body,
            purpose: "orientation_invite",
            candidateId,
            candidateName,
            orientation_date: orientationDate,
            orientation_time: orientationTime,
            attachments,
        });
    }
    /**
     * Send notification email to hiring manager
     */
    async sendHiringManagerNotification(hiringManagerEmail, hiringManagerName, candidateName, candidateEmail, startDate, orientationDate) {
        const notificationHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2c3e50;">Orientation Program Notification</h2>
        
        <p>Dear <strong>${hiringManagerName}</strong>,</p>
        
        <p>This is to inform you that the orientation program has been scheduled for your new hire.</p>
        
        <div style="background-color: #e8f5e9; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #4caf50;">
          <h3 style="color: #2c3e50; margin-top: 0;">✅ Hire Details</h3>
          <p><strong>Candidate Name:</strong> ${candidateName}</p>
          <p><strong>Candidate Email:</strong> ${candidateEmail}</p>
          <p><strong>Start Date:</strong> ${startDate}</p>
          <p><strong>Orientation Date:</strong> ${orientationDate}</p>
        </div>
        
        <p>The candidate has been sent the orientation program schedule and calendar invite via email.</p>
        
        <p style="color: #7f8c8d;">This is an automated notification. Please do not reply to this email.</p>
        
        <p style="margin-top: 30px; color: #7f8c8d;">Best regards,<br/>
        <strong>HR Automation System</strong></p>
      </div>
    `;
        return this.sendEmail({
            to: hiringManagerEmail,
            recipientName: hiringManagerName,
            subject: `Orientation Scheduled for ${candidateName}`,
            html: notificationHtml,
            purpose: "notification",
            candidateId: candidateName,
            candidateName,
        });
    }
    getEmailStats() {
        return EmailHistoryService_1.default.getStats();
    }
    getAllEmails() {
        return EmailHistoryService_1.default.getAll();
    }
    getEmailsByCandidateId(candidateId) {
        return EmailHistoryService_1.default.getByCandidateId(candidateId);
    }
}
EmailService.graphClient = null;
EmailService.credential = null;
exports.default = new EmailService();
//# sourceMappingURL=EmailService.js.map