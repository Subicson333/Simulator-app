import * as nodemailer from "nodemailer";
import EmailHistoryService, { EmailRecord } from "./EmailHistoryService";

// Gmail SMTP Configuration
const GMAIL_USER = "mukeshkannansubbaiah18@gmail.com";
const GMAIL_PASSWORD = "ddpu wwkm rxxz jdhx"; // App-specific password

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
  private transporter: nodemailer.Transporter;
  private initialized: boolean = false;

  constructor() {
    this.transporter = nodemailer.createTransport({
      service: "gmail",
      host: "smtp.gmail.com",
      port: 587,
      secure: false, // TLS
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_PASSWORD,
      },
    });

    this.testConnection();
  }

  private async testConnection() {
    try {
      await this.transporter.verify();
      this.initialized = true;
      console.log("✅ Email service initialized successfully");
    } catch (error) {
      console.error("❌ Email service failed to initialize:", error);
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
      if (!this.initialized) {
        throw new Error("Email service not initialized");
      }

      const mailOptions = {
        from: `"HR Team" <${GMAIL_USER}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        attachments: options.attachments || [],
      };

      const info = await this.transporter.sendMail(mailOptions);

      // Update status to sent
      EmailHistoryService.updateStatus(emailRecord.id, "sent");

      console.log(`✅ Email sent to ${options.to} (Message ID: ${info.messageId})`);

      return {
        ...emailRecord,
        status: "sent",
      };
    } catch (error: any) {
      const errorMessage = error.message || "Unknown error";
      EmailHistoryService.updateStatus(emailRecord.id, "failed", errorMessage);

      console.error(`❌ Failed to send email to ${options.to}:`, errorMessage);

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
    hrEmail: string = "hr@company.com",
    timezone: string = "IST",
    calendarInviteIcs?: string
  ): Promise<EmailRecord> {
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
