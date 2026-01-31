/**
 * Orientation Email Scheduler
 * Background service that processes scheduled orientation emails
 * 
 * Rules:
 * - Checks every 60 seconds for due emails
 * - Sends emails for schedules with status "ready" (immediate)
 * - Sends emails for schedules with status "pending" when 7-day threshold is reached
 * - Timezone-aware processing
 */

import SchedulerService, { ScheduledOrientation } from "./SchedulerService";

export class OrientationEmailScheduler {
  private static isRunning = false;
  private static jobInterval: NodeJS.Timeout | null = null;
  private static readonly CHECK_INTERVAL_MS = 60000; // 60 seconds

  /**
   * Start the background scheduler
   */
  static start(): void {
    if (this.isRunning) {
      console.log("⚠️  Orientation email scheduler already running");
      return;
    }

    this.isRunning = true;
    console.log("🔄 Starting orientation email scheduler...");
    console.log(`   Checking every ${this.CHECK_INTERVAL_MS / 1000} seconds`);

    // Process immediately on startup
    this.processScheduledEmails();

    // Then run periodically
    this.jobInterval = setInterval(() => {
      this.processScheduledEmails();
    }, this.CHECK_INTERVAL_MS);

    console.log("✅ Orientation email scheduler started\n");
  }

  /**
   * Stop the scheduler
   */
  static stop(): void {
    if (!this.isRunning) return;

    if (this.jobInterval) {
      clearInterval(this.jobInterval);
      this.jobInterval = null;
    }

    this.isRunning = false;
    console.log("⏹️  Orientation email scheduler stopped");
  }

  /**
   * Process all scheduled emails that are due
   */
  private static async processScheduledEmails(): Promise<void> {
    try {
      console.log(`\n🔍 [${new Date().toISOString()}] Checking for due orientations...`);
      const dueOrientations = SchedulerService.getDueOrientations();

      if (dueOrientations.length === 0) {
        console.log(`   ℹ️  No orientations due at this time`);
        return;
      }

      console.log(`\n⏰ [${new Date().toISOString()}] Processing ${dueOrientations.length} due orientation(s)...`);

      for (const orientation of dueOrientations) {
        await this.sendOrientationEmail(orientation);
      }

      console.log(`✅ Batch processing complete\n`);
    } catch (error: any) {
      console.error("❌ Scheduler error:", error.message);
      // Continue running - fail silently
    }
  }

  /**
   * Send orientation email for a specific schedule
   */
  private static async sendOrientationEmail(orientation: ScheduledOrientation): Promise<void> {
    try {
      console.log(`📧 Sending orientation email for: ${orientation.candidateName}`);
      console.log(`   Status: ${orientation.status}`);
      console.log(`   Start Date: ${orientation.startDate}`);
      console.log(`   Orientation Date: ${orientation.orientationDate}`);

      // Use the existing triggerOrientationNow method
      const success = await SchedulerService.triggerOrientationNow(orientation.candidateId);

      if (success) {
        console.log(`✅ Email sent successfully to ${orientation.candidateEmail}`);
      } else {
        console.error(`❌ Failed to send email to ${orientation.candidateEmail}`);
      }
    } catch (error: any) {
      console.error(`❌ Error sending orientation email for ${orientation.candidateName}:`, error.message);
    }
  }

  /**
   * Get scheduler status
   */
  static getStatus(): { running: boolean; checkIntervalSeconds: number } {
    return {
      running: this.isRunning,
      checkIntervalSeconds: this.CHECK_INTERVAL_MS / 1000,
    };
  }

  /**
   * Manually trigger processing (for testing)
   */
  static async triggerManualCheck(): Promise<void> {
    console.log("\n🔧 Manual scheduler check triggered...");
    await this.processScheduledEmails();
  }
}

export default OrientationEmailScheduler;
