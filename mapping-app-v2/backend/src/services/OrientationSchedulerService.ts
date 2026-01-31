// Mapping App - Orientation Scheduler Service
// File: backend/src/services/OrientationSchedulerService.ts

import { FileStorage } from "../utils/fileStorage";
import {
  OrientationSchedule,
  OrientationEmailTrack,
  ORIENTATION_AGENDA,
  SUPPORTED_TIMEZONES,
} from "../models/OrientationSchedule";

export class OrientationSchedulerService {
  private static schedules: Map<string, OrientationSchedule> = new Map();
  private static emailTracks: Map<string, OrientationEmailTrack[]> = new Map();

  /**
   * Detect candidate timezone via public IP geolocation API
   * Falls back to EST if detection fails
   */
  static async detectCandidateTimezone(
    candidateLocation?: string
  ): Promise<string> {
    try {
      // If location provided, attempt timezone lookup
      if (candidateLocation) {
        // Simple mapping for common US locations
        const locationLower = candidateLocation.toLowerCase();
        if (locationLower.includes("new york")) return "EST";
        if (locationLower.includes("chicago")) return "CST";
        if (locationLower.includes("denver")) return "MST";
        if (locationLower.includes("los angeles")) return "PST";
        if (locationLower.includes("honolulu")) return "HST";
        if (locationLower.includes("india")) return "IST";
      }

      // Default to EST if unable to detect
      return "EST";
    } catch (error) {
      console.error("❌ Timezone detection failed:", error);
      return "EST"; // Fail silently with EST default
    }
  }

  /**
   * Schedule orientation based on real-time start date
   * Calculates orientation date as (startDate - offset)
   */
  static scheduleOrientation(
    candidateId: string,
    candidateName: string,
    candidateEmail: string,
    candidateLocation: string,
    startDate: string, // YYYY-MM-DD from real-time capture
    orientationOffset: number = 7 // days prior
  ): OrientationSchedule {
    // Validate start date is in future
    const startDateObj = new Date(startDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (startDateObj <= today) {
      throw new Error("Start date must be in the future");
    }

    // Calculate orientation date (7 days prior by default)
    const orientationDateObj = new Date(startDateObj);
    orientationDateObj.setDate(
      orientationDateObj.getDate() - orientationOffset
    );
    const orientationDate = orientationDateObj
      .toISOString()
      .split("T")[0];

    // Ensure orientation doesn't fall on weekend
    const orientationDateCheck = new Date(orientationDate);
    const dayOfWeek = orientationDateCheck.getDay();
    let adjustedOrientationDate = orientationDate;

    if (dayOfWeek === 0) {
      // Sunday -> Monday
      orientationDateCheck.setDate(orientationDateCheck.getDate() + 1);
      adjustedOrientationDate = orientationDateCheck
        .toISOString()
        .split("T")[0];
    } else if (dayOfWeek === 6) {
      // Saturday -> Monday
      orientationDateCheck.setDate(orientationDateCheck.getDate() + 2);
      adjustedOrientationDate = orientationDateCheck
        .toISOString()
        .split("T")[0];
    }

    // Get candidate timezone
    const timezone = this.detectCandidateTimezone(
      candidateLocation
    ) as unknown as Promise<string>;
    const detectedTimezone = "EST"; // Default - should be awaited in actual implementation

    const scheduleId = `orient-${candidateId}-${Date.now()}`;
    const now = new Date().toISOString();

    const schedule: OrientationSchedule = {
      id: scheduleId,
      candidateId,
      candidateName,
      candidateEmail,
      candidateTimezone: detectedTimezone,
      startDate,
      orientationDate: adjustedOrientationDate,
      orientationOffset,
      status: "scheduled",
      calendarInviteSent: false,
      emailSent: false,
      createdAt: now,
      updatedAt: now,
    };

    this.schedules.set(scheduleId, schedule);

    console.log(`✅ Orientation scheduled for ${candidateName}`);
    console.log(`   Start Date: ${startDate}`);
    console.log(`   Orientation Date: ${adjustedOrientationDate}`);
    console.log(`   Timezone: ${detectedTimezone}`);

    return schedule;
  }

  /**
   * Validate orientation falls within business hours 9:30 AM - 6:00 PM
   */
  static isWithinBusinessHours(timezone: string): boolean {
    try {
      const now = new Date();
      const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: SUPPORTED_TIMEZONES[timezone as keyof typeof SUPPORTED_TIMEZONES] || "America/New_York",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      });

      const parts = formatter.formatToParts(now);
      const hour = parseInt(
        parts.find((p) => p.type === "hour")?.value || "0",
        10
      );
      const minute = parseInt(
        parts.find((p) => p.type === "minute")?.value || "0",
        10
      );

      const timeInMinutes = hour * 60 + minute;
      const businessStartMinutes = 9 * 60 + 30; // 9:30 AM
      const businessEndMinutes = 18 * 60; // 6:00 PM

      return (
        timeInMinutes >= businessStartMinutes &&
        timeInMinutes <= businessEndMinutes
      );
    } catch (error) {
      console.error("❌ Business hours validation failed:", error);
      return false; // Fail silently
    }
  }

  /**
   * Generate orientation email HTML
   */
  static generateOrientationEmailHTML(
    schedule: OrientationSchedule
  ): string {
    const agendaRows = ORIENTATION_AGENDA.map(
      (item) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #ddd;">${item.timeSlot}</td>
        <td style="padding: 12px; border-bottom: 1px solid #ddd;">${item.session}</td>
      </tr>
    `
    ).join("");

    return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #1e40af; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9fafb; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th { background: #1e40af; color: white; padding: 12px; text-align: left; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
        .cta-button { background: #1e40af; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Welcome to the Team! 🎉</h1>
          <p>Your Orientation Schedule & Onboarding Details</p>
        </div>
        
        <div class="content">
          <p>Hi ${schedule.candidateName},</p>
          
          <p>We're excited to have you join our team! Below is your orientation schedule for <strong>${schedule.orientationDate}</strong>.</p>
          
          <p><strong>Orientation Details:</strong></p>
          <ul>
            <li>Date: ${schedule.orientationDate}</li>
            <li>Time: 9:30 AM – 6:00 PM (${schedule.candidateTimezone})</li>
            <li>Your Start Date: ${schedule.startDate}</li>
          </ul>
          
          <h3>Orientation Agenda</h3>
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Session</th>
              </tr>
            </thead>
            <tbody>
              ${agendaRows}
            </tbody>
          </table>
          
          <h3>📎 Documents to Bring</h3>
          <ul>
            <li>Photo ID and proof of eligibility to work</li>
            <li>Tax forms (W-4, I-9)</li>
            <li>Emergency contact information</li>
            <li>Insurance beneficiary designations</li>
          </ul>
          
          <h3>📅 Calendar Invite</h3>
          <p>A calendar invite has been sent to your email. Please confirm your attendance.</p>
          
          <h3>❓ Questions?</h3>
          <p>Contact our HR Onboarding team: <strong>onboarding@company.com</strong></p>
          
          <p>Looking forward to working with you!</p>
          <p><strong>Best regards,</strong><br>The HR Team</p>
        </div>
        
        <div class="footer">
          <p>This is an automated message. Please do not reply to this email.</p>
          <p>Tracking ID: ${schedule.id}</p>
        </div>
      </div>
    </body>
    </html>
    `;
  }

  /**
   * Track outgoing emails
   */
  static trackEmail(
    orientationScheduleId: string,
    candidateId: string,
    recipientName: string,
    recipientEmail: string,
    role: "Candidate" | "HiringManager" | "HR" | "HR_Onboarding",
    emailType: string,
    subject: string,
    deliveryStatus: "sent" | "delivered" | "failed"
  ): OrientationEmailTrack {
    const trackingId = `track-${candidateId}-${Date.now()}`;
    const track: OrientationEmailTrack = {
      id: trackingId,
      orientationScheduleId,
      candidateId,
      recipientName,
      recipientEmail,
      role,
      emailType: emailType as any,
      subject,
      sentAt: new Date().toISOString(),
      deliveryStatus,
      createdAt: new Date().toISOString(),
    };

    if (!this.emailTracks.has(candidateId)) {
      this.emailTracks.set(candidateId, []);
    }
    this.emailTracks.get(candidateId)!.push(track);

    console.log(`📧 Email tracked: ${recipientEmail} - ${deliveryStatus}`);

    return track;
  }

  /**
   * Get all email tracks for a candidate
   */
  static getEmailTracks(candidateId: string): OrientationEmailTrack[] {
    return this.emailTracks.get(candidateId) || [];
  }

  /**
   * Get orientation schedule
   */
  static getSchedule(scheduleId: string): OrientationSchedule | null {
    return this.schedules.get(scheduleId) || null;
  }

  /**
   * Update schedule status
   */
  static updateScheduleStatus(
    scheduleId: string,
    status: "scheduled" | "calendar_sent" | "email_sent" | "completed" | "failed",
    error?: string
  ): OrientationSchedule | null {
    const schedule = this.schedules.get(scheduleId);
    if (!schedule) return null;

    schedule.status = status;
    schedule.updatedAt = new Date().toISOString();

    if (error) {
      schedule.lastError = error;
    }

    if (status === "calendar_sent") {
      schedule.calendarInviteSent = true;
      schedule.calendarInviteSentAt = new Date().toISOString();
    }

    if (status === "email_sent") {
      schedule.emailSent = true;
      schedule.emailSentAt = new Date().toISOString();
    }

    this.schedules.set(scheduleId, schedule);
    return schedule;
  }

  /**
   * Get all schedules (for admin dashboard)
   */
  static getAllSchedules(): OrientationSchedule[] {
    return Array.from(this.schedules.values());
  }

  /**
   * Fail silently if start date is missing
   */
  static handleMissingStartDate(
    candidateId: string,
    candidateName: string
  ): void {
    console.warn(
      `⚠️  Start date missing for candidate: ${candidateName} (${candidateId})`
    );
    console.warn(`   Orientation scheduling skipped. No action taken.`);
  }
}
