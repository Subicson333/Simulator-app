import { Client } from '@microsoft/microsoft-graph-client';
import { ClientSecretCredential } from '@azure/identity';
import EmailHistoryService, { EmailRecord } from "./EmailHistoryService";
import EmailTemplateService from "./EmailTemplateService";
import { getMsGraphConfig, isMsGraphConfigured } from '../config/msGraph.config';

interface EmailOptions {
  to: string;
  recipientName: string;
  subject: string;
  html: string;
  purpose: "orientation_invite" | "onboarding_info" | "notification" | "reminder" | "other";
  candidateId?: string;
  candidateName?: string;
  orientation_date?: string;
  orientation_time?: string;
  attachments?: any[];
}

class EmailService {
  private static graphClient: Client | null = null;
  private static credential: ClientSecretCredential | null = null;
  private initialized: boolean = false;

  constructor() {
    this.initializeGraphClient();
  }

  /**
   * Initialize Microsoft Graph client for sending emails
   */
  private async initializeGraphClient() {
    if (EmailService.graphClient) {
      this.initialized = true;
      return;
    }

    if (!isMsGraphConfigured()) {
      console.error("❌ Microsoft Graph API is not configured. Please set MS_GRAPH_* environment variables.");
      this.initialized = false;
      return;
    }

    const config = getMsGraphConfig();

    try {
      console.log('🔐 Initializing Email Service with Microsoft Graph...');
      
      // Create Azure AD client credentials
      EmailService.credential = new ClientSecretCredential(
        config.tenantId,
        config.clientId,
        config.clientSecret
      );

      // Initialize Graph client with token credential
      EmailService.graphClient = Client.initWithMiddleware({
        authProvider: {
          getAccessToken: async () => {
            const tokenResponse = await EmailService.credential!.getToken(config.scopes);
            return tokenResponse.token;
          }
        }
      });

      this.initialized = true;
      console.log("✅ Email service initialized successfully with Microsoft Graph");
    } catch (error: any) {
      console.error("❌ Email service failed to initialize:", error.message);
      this.initialized = false;
    }
  }

  async sendEmail(options: EmailOptions): Promise<EmailRecord> {
    const emailRecord = EmailHistoryService.logEmail({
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

      const config = getMsGraphConfig();
      const senderEmail = config.pxOpsCalendarEmail;

      // Prepare email message for Microsoft Graph API
      const message: any = {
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
        message.attachments = options.attachments.map((att: any) => ({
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
      EmailHistoryService.updateStatus(emailRecord.id, "sent");

      console.log(`✅ Email sent to ${options.to} via Microsoft Graph`);

      return {
        ...emailRecord,
        status: "sent",
      };
    } catch (error: any) {
      const errorMessage = error.message || "Unknown error";
      EmailHistoryService.updateStatus(emailRecord.id, "failed", errorMessage);

      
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
  async sendOrientationEmail(
    candidateEmail: string,
    candidateName: string,
    candidateId: string,
    orientationDate: string,
    orientationTime: string,
    companyName: string = "Our Company",
    hrName: string = "HR Team",
    hrEmail: string = "subicson.manickam@qeagle.com",
    timezone: string = "IST",
    calendarInviteIcs?: string,
    teamsLink?: string
  ): Promise<EmailRecord> {
    // Load template dynamically from EmailTemplateService
    const rendered = EmailTemplateService.renderTemplate("orientation_invite", {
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
  async sendHiringManagerNotification(
    hiringManagerEmail: string,
    hiringManagerName: string,
    candidateName: string,
    candidateEmail: string,
    startDate: string,
    orientationDate: string
  ): Promise<EmailRecord> {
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
    return EmailHistoryService.getStats();
  }

  getAllEmails() {
    return EmailHistoryService.getAll();
  }

  getEmailsByCandidateId(candidateId: string) {
    return EmailHistoryService.getByCandidateId(candidateId);
  }
}

export default new EmailService();
