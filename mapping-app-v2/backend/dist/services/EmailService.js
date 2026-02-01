"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const microsoft_graph_client_1 = require("@microsoft/microsoft-graph-client");
const identity_1 = require("@azure/identity");
const EmailHistoryService_1 = __importDefault(require("./EmailHistoryService"));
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
    async sendOrientationEmail(candidateEmail, candidateName, candidateId, orientationDate, orientationTime, companyName = "Our Company", hrName = "HR Team", hrEmail = "subicson.manickam@qeagle.com", timezone = "IST", calendarInviteIcs) {
        const orientationHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2c3e50;">Orientation Program Schedule – Welcome to the Team! 🎉</h2>
        
        <p>Hello <strong>${candidateName}</strong>,</p>
        
        <p>Welcome to <strong>${companyName}</strong>! We're excited to have you join us.</p>
        
        <p>Please find below the orientation schedule for your first day:</p>
        
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #2c3e50;">🗓 Orientation Program – Day 1</h3>
          
          <p><strong>Date:</strong> ${orientationDate}</p>
          <p><strong>Time:</strong> ${orientationTime} (${timezone})</p>
          <p><strong>Mode:</strong> Office / Online – Meeting Link will be shared separately</p>
        </div>
        
        <h3 style="color: #2c3e50;">⏰ Schedule Breakdown</h3>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr style="background-color: #ecf0f1;">
            <td style="padding: 10px; border: 1px solid #bdc3c7;"><strong>Time Slot</strong></td>
            <td style="padding: 10px; border: 1px solid #bdc3c7;"><strong>Activity</strong></td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">10:00 AM – 10:30 AM</td>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">Welcome Session & Company Overview</td>
          </tr>
          <tr style="background-color: #f8f9fa;">
            <td style="padding: 10px; border: 1px solid #bdc3c7;">10:30 AM – 11:15 AM</td>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">HR Policies, Benefits & Documentation</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">11:15 AM – 11:30 AM</td>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">Break ☕</td>
          </tr>
          <tr style="background-color: #f8f9fa;">
            <td style="padding: 10px; border: 1px solid #bdc3c7;">11:30 AM – 12:30 PM</td>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">Team Introduction & Role Expectations</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">12:30 PM – 1:30 PM</td>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">Lunch Break 🍽️</td>
          </tr>
          <tr style="background-color: #f8f9fa;">
            <td style="padding: 10px; border: 1px solid #bdc3c7;">1:30 PM – 2:30 PM</td>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">IT Setup & Tool Access Walkthrough</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">2:30 PM – 3:30 PM</td>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">Project Overview & Next Steps</td>
          </tr>
          <tr style="background-color: #f8f9fa;">
            <td style="padding: 10px; border: 1px solid #bdc3c7;">3:30 PM – 4:00 PM</td>
            <td style="padding: 10px; border: 1px solid #bdc3c7;">Q&A Session 💬</td>
          </tr>
        </table>
        
        <p><strong>📎 Calendar Invite:</strong> A calendar invite is attached to this email. Please accept it to add the orientation to your schedule.</p>
        
        <p><strong>Questions?</strong> Contact us at <a href="mailto:${hrEmail}">${hrEmail}</a></p>
        
        <p style="margin-top: 30px; color: #7f8c8d;">Best regards,<br/>
        <strong>${hrName}</strong><br/>
        <strong>${companyName}</strong></p>
      </div>
    `;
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
            subject: "Orientation Program Schedule – Welcome to the Team!",
            html: orientationHtml,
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