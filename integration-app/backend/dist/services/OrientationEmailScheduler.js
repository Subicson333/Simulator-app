"use strict";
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrientationEmailScheduler = void 0;
const SchedulerService_1 = __importDefault(require("./SchedulerService"));
class OrientationEmailScheduler {
    /**
     * Start the background scheduler
     */
    static start() {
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
    static stop() {
        if (!this.isRunning)
            return;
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
    static async processScheduledEmails() {
        try {
            console.log(`\n🔍 [${new Date().toISOString()}] Checking for due orientations...`);
            const dueOrientations = SchedulerService_1.default.getDueOrientations();
            if (dueOrientations.length === 0) {
                console.log(`   ℹ️  No orientations due at this time`);
                return;
            }
            console.log(`\n⏰ [${new Date().toISOString()}] Processing ${dueOrientations.length} due orientation(s)...`);
            for (const orientation of dueOrientations) {
                await this.sendOrientationEmail(orientation);
            }
            console.log(`✅ Batch processing complete\n`);
        }
        catch (error) {
            console.error("❌ Scheduler error:", error.message);
            // Continue running - fail silently
        }
    }
    /**
     * Send orientation email for a specific schedule
     */
    static async sendOrientationEmail(orientation) {
        try {
            console.log(`📧 Sending orientation email for: ${orientation.candidateName}`);
            console.log(`   Status: ${orientation.status}`);
            console.log(`   Start Date: ${orientation.startDate}`);
            console.log(`   Orientation Date: ${orientation.orientationDate}`);
            // Use the existing triggerOrientationNow method
            const success = await SchedulerService_1.default.triggerOrientationNow(orientation.candidateId);
            if (success) {
                console.log(`✅ Email sent successfully to ${orientation.candidateEmail}`);
            }
            else {
                console.error(`❌ Failed to send email to ${orientation.candidateEmail}`);
            }
        }
        catch (error) {
            console.error(`❌ Error sending orientation email for ${orientation.candidateName}:`, error.message);
        }
    }
    /**
     * Get scheduler status
     */
    static getStatus() {
        return {
            running: this.isRunning,
            checkIntervalSeconds: this.CHECK_INTERVAL_MS / 1000,
        };
    }
    /**
     * Manually trigger processing (for testing)
     */
    static async triggerManualCheck() {
        console.log("\n🔧 Manual scheduler check triggered...");
        await this.processScheduledEmails();
    }
}
exports.OrientationEmailScheduler = OrientationEmailScheduler;
OrientationEmailScheduler.isRunning = false;
OrientationEmailScheduler.jobInterval = null;
OrientationEmailScheduler.CHECK_INTERVAL_MS = 60000; // 60 seconds
exports.default = OrientationEmailScheduler;
//# sourceMappingURL=OrientationEmailScheduler.js.map