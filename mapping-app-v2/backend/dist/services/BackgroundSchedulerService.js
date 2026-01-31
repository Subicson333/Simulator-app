"use strict";
// Mapping App - Background Scheduler Engine
// File: backend/src/services/BackgroundSchedulerService.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackgroundSchedulerService = void 0;
const OrientationSchedulerService_1 = require("./OrientationSchedulerService");
class BackgroundSchedulerService {
    /**
     * Start the background scheduler (non-blocking, idempotent)
     * Runs every 60 seconds
     */
    static startScheduler() {
        if (this.isRunning) {
            console.log("⚠️  Scheduler already running");
            return;
        }
        this.isRunning = true;
        console.log("🔄 Starting background orientation scheduler...");
        // Process schedules immediately on startup
        this.processSchedules();
        // Then run every 60 seconds
        this.jobInterval = setInterval(() => {
            this.processSchedules();
        }, 60000);
        console.log("✅ Background scheduler started (runs every 60 seconds)");
    }
    /**
     * Stop the scheduler gracefully
     */
    static stopScheduler() {
        if (!this.isRunning)
            return;
        if (this.jobInterval) {
            clearInterval(this.jobInterval);
            this.jobInterval = null;
        }
        this.isRunning = false;
        console.log("⏹️  Background scheduler stopped");
    }
    /**
     * Core scheduling logic (restart-safe, idempotent)
     * Processes all pending schedules and sends emails
     */
    static processSchedules() {
        try {
            const schedules = OrientationSchedulerService_1.OrientationSchedulerService.getAllSchedules();
            for (const schedule of schedules) {
                // Idempotent: Skip if already processed
                if (this.processedSchedules.has(schedule.id)) {
                    continue;
                }
                // Only process scheduled items
                if (schedule.status !== "scheduled") {
                    this.processedSchedules.add(schedule.id);
                    continue;
                }
                // Check if orientation date has arrived
                const today = new Date().toISOString().split("T")[0];
                if (schedule.orientationDate === today) {
                    this.sendOrientationEmails(schedule);
                    this.processedSchedules.add(schedule.id);
                }
                else if (schedule.orientationDate < today) {
                    // Past date without sending - mark as failed
                    OrientationSchedulerService_1.OrientationSchedulerService.updateScheduleStatus(schedule.id, "failed", "Orientation date passed without sending");
                    this.processedSchedules.add(schedule.id);
                }
            }
        }
        catch (error) {
            console.error("❌ Scheduler error:", error);
            // Continue running - fail silently
        }
    }
    /**
     * Send orientation emails (calendar invite + notification)
     * Non-blocking
     */
    static sendOrientationEmails(schedule) {
        try {
            console.log(`📧 Sending orientation emails for: ${schedule.candidateName}`);
            // Generate email HTML
            const emailHTML = OrientationSchedulerService_1.OrientationSchedulerService.generateOrientationEmailHTML(schedule);
            // Send to candidate
            this.sendEmail(schedule.candidateEmail, schedule.candidateName, "Candidate", "orientation_schedule", "Your Orientation Schedule & Onboarding Details – Welcome to the Team!", emailHTML);
            // Send calendar invite (mock)
            this.sendCalendarInvite(schedule);
            // Update status
            OrientationSchedulerService_1.OrientationSchedulerService.updateScheduleStatus(schedule.id, "email_sent");
            console.log(`✅ Orientation emails sent for: ${schedule.candidateName}`);
        }
        catch (error) {
            console.error(`❌ Failed to send orientation emails:`, error);
            OrientationSchedulerService_1.OrientationSchedulerService.updateScheduleStatus(schedule.id, "failed", String(error));
        }
    }
    /**
     * Send calendar invite (mock implementation)
     */
    static sendCalendarInvite(schedule) {
        try {
            // Mock calendar invite generation
            const iCalFormat = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Company//Orientation//EN
BEGIN:VEVENT
UID:${schedule.id}
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")}Z
DTSTART:${schedule.orientationDate.replace(/-/g, "")}T093000Z
DTEND:${schedule.orientationDate.replace(/-/g, "")}T180000Z
SUMMARY:Employee Orientation - ${schedule.candidateName}
DESCRIPTION:Your onboarding and orientation session
LOCATION:Conference Room / Virtual
ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${schedule.candidateEmail}
END:VEVENT
END:VCALENDAR`;
            console.log(`📅 Calendar invite generated for: ${schedule.candidateName}`);
            // Track calendar invite
            OrientationSchedulerService_1.OrientationSchedulerService.trackEmail(schedule.id, schedule.candidateId, schedule.candidateName, schedule.candidateEmail, "Candidate", "calendar_invite", `Calendar Invite: Employee Orientation - ${schedule.orientationDate}`, "sent");
            OrientationSchedulerService_1.OrientationSchedulerService.updateScheduleStatus(schedule.id, "calendar_sent");
        }
        catch (error) {
            console.error("❌ Calendar invite failed:", error);
        }
    }
    /**
     * Mock email sending with tracking
     */
    static sendEmail(to, toName, role, emailType, subject, htmlBody) {
        try {
            // In production, integrate with SendGrid, AWS SES, or similar
            // For now, just track in memory
            console.log(`   📨 To: ${toName} <${to}>`);
            console.log(`   📨 Subject: ${subject}`);
            console.log(`   📨 Type: ${emailType}`);
            // Simulate successful send
            const delivered = Math.random() > 0.05; // 95% success rate
            // In real implementation, this would be called from email service callback
            // OrientationSchedulerService.trackEmail(
            //   scheduleId,
            //   candidateId,
            //   toName,
            //   to,
            //   role,
            //   emailType,
            //   subject,
            //   delivered ? "delivered" : "failed"
            // );
        }
        catch (error) {
            console.error("❌ Email send failed:", error);
        }
    }
    /**
     * Get scheduler status
     */
    static getSchedulerStatus() {
        const allSchedules = OrientationSchedulerService_1.OrientationSchedulerService.getAllSchedules();
        return {
            isRunning: this.isRunning,
            processedSchedules: this.processedSchedules.size,
            totalSchedules: allSchedules.length,
        };
    }
    /**
     * Reset scheduler (for testing/debugging)
     */
    static resetScheduler() {
        this.stopScheduler();
        this.processedSchedules.clear();
        this.startScheduler();
        console.log("🔄 Scheduler reset");
    }
}
exports.BackgroundSchedulerService = BackgroundSchedulerService;
BackgroundSchedulerService.isRunning = false;
BackgroundSchedulerService.jobInterval = null;
BackgroundSchedulerService.processedSchedules = new Set();
//# sourceMappingURL=BackgroundSchedulerService.js.map