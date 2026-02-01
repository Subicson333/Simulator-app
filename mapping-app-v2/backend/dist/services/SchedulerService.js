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
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const EmailService_1 = __importDefault(require("./EmailService"));
const TimezoneService_1 = __importDefault(require("./TimezoneService"));
class SchedulerService {
    constructor() {
        this.scheduleFile = path.join(__dirname, "../../data/orientation-schedules.json");
        this.configFile = path.join(__dirname, "../../data/scheduler-config.json");
        this.config = {
            offsetDays: 7,
            baseHour: 10,
            autoSend: true,
        };
        this.ensureDataDirectory();
        this.loadConfig();
    }
    ensureDataDirectory() {
        const dir = path.dirname(this.scheduleFile);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    }
    loadConfig() {
        try {
            if (fs.existsSync(this.configFile)) {
                const data = fs.readFileSync(this.configFile, "utf-8");
                this.config = JSON.parse(data);
            }
            else {
                this.saveConfig();
            }
        }
        catch (error) {
            console.error("Error loading scheduler config:", error);
        }
    }
    saveConfig() {
        fs.writeFileSync(this.configFile, JSON.stringify(this.config, null, 2));
    }
    updateConfig(config) {
        this.config = { ...this.config, ...config };
        this.saveConfig();
        console.log("📅 Scheduler config updated:", this.config);
        return this.config;
    }
    getConfig() {
        return this.config;
    }
    generateId() {
        return `schedule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    getSchedules() {
        try {
            if (!fs.existsSync(this.scheduleFile)) {
                return [];
            }
            const data = fs.readFileSync(this.scheduleFile, "utf-8");
            return JSON.parse(data) || [];
        }
        catch (error) {
            console.error("Error reading schedules:", error);
            return [];
        }
    }
    saveSchedules(schedules) {
        fs.writeFileSync(this.scheduleFile, JSON.stringify(schedules, null, 2));
    }
    /**
     * Schedule an orientation for a candidate with 7-day smart trigger logic
     *
     * Rules:
     * - Orientation date = Start date (always)
     * - If start date > 7 days away: Schedule email to send 7 days before start date
     * - If start date ≤ 7 days away: Send immediately
     */
    scheduleOrientation(candidateId, candidateName, candidateEmail, candidateLocation, startDate // YYYY-MM-DD
    ) {
        const schedules = this.getSchedules();
        // Check if already scheduled
        const existing = schedules.find((s) => s.candidateId === candidateId);
        if (existing) {
            return existing;
        }
        // Parse dates as UTC to avoid timezone offset issues
        const start = new Date(startDate + 'T00:00:00Z');
        const today = new Date();
        // Normalize today to UTC start of day
        const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
        // Calculate days until start date
        const daysUntilStart = Math.ceil((start.getTime() - todayUTC.getTime()) / (1000 * 60 * 60 * 24));
        console.log(`\n📊 Scheduling Analysis for ${candidateName}:`);
        console.log(`   Start Date: ${startDate}`);
        console.log(`   Today: ${todayUTC.toISOString().split('T')[0]}`);
        console.log(`   Days Until Start: ${daysUntilStart}`);
        // 🎯 CRITICAL FIX: Orientation date ALWAYS equals start date
        // The orientation happens ON the start date, not before it
        const orientationDate = startDate;
        // 🎯 Rule: Calculate email send timing (7-day logic)
        // This determines WHEN to send the email, not when orientation happens
        let shouldSendImmediately = false;
        if (daysUntilStart > 7) {
            // More than 7 days away: Email will send 7 days before start date
            shouldSendImmediately = false;
            console.log(`   ⏳ Email scheduled to send 7 days before start date`);
            console.log(`   📅 Orientation Date: ${orientationDate} (on start date)`);
        }
        else {
            // 7 days or less: Send email immediately
            shouldSendImmediately = true;
            console.log(`   📧 Email will send IMMEDIATELY (start date within 7 days)`);
            console.log(`   📅 Orientation Date: ${orientationDate} (on start date)`);
        }
        // Get timezone
        const timezoneMapping = TimezoneService_1.default.getTimezoneByLocation(candidateLocation);
        const timezone = timezoneMapping?.timezone || "Asia/Kolkata"; // Default to IST
        // Get orientation time in local timezone
        const orientationTime = TimezoneService_1.default.getOrientationTimeInLocalTimezone(this.config.baseHour, timezone);
        const schedule = {
            id: this.generateId(),
            candidateId,
            candidateName,
            candidateEmail,
            candidateLocation,
            startDate,
            orientationDate, // ALWAYS equals start date
            orientationTime,
            timezone,
            status: shouldSendImmediately ? "ready" : "pending",
            scheduledAt: new Date().toISOString(),
        };
        schedules.push(schedule);
        this.saveSchedules(schedules);
        console.log(`✅ Orientation scheduled successfully`);
        console.log(`   Orientation Date: ${orientationDate} at ${orientationTime} ${timezone}`);
        console.log(`   Status: ${schedule.status} ${shouldSendImmediately ? '(will send immediately)' : '(will send 7 days before start)'}`);
        return schedule;
    }
    /**
     * Get all pending orientations
     */
    getPendingOrientations() {
        const schedules = this.getSchedules();
        return schedules.filter((s) => s.status === "pending");
    }
    /**
     * Get orientations that are ready to send (immediate or due)
     * Includes:
     * - Status "ready" (within 7 days, should send immediately)
     * - Status "pending" where we've reached 7 days before start date
     */
    getDueOrientations() {
        const schedules = this.getSchedules();
        const today = new Date();
        const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
        return schedules.filter((s) => {
            // Ready status: should send immediately
            if (s.status === "ready") {
                console.log(`   📧 Found READY schedule: ${s.candidateName} - will send now`);
                return true;
            }
            // Pending status: check if today is >= 7 days before start date
            if (s.status === "pending") {
                const start = new Date(s.startDate + 'T00:00:00Z');
                // Calculate the send date (7 days before start)
                const sendDate = new Date(start);
                sendDate.setUTCDate(sendDate.getUTCDate() - 7);
                // Check if today >= send date
                const isDue = todayUTC.getTime() >= sendDate.getTime();
                if (isDue) {
                    console.log(`   📧 Found DUE pending schedule: ${s.candidateName} - send date reached`);
                }
                return isDue;
            }
            return false;
        });
    }
    /**
     * Process and send all due orientation emails
     */
    async processDueOrientations() {
        const dueOrientations = this.getDueOrientations();
        let sent = 0;
        let failed = 0;
        console.log(`\n⏰ Processing ${dueOrientations.length} due orientation(s)...`);
        for (const orientation of dueOrientations) {
            try {
                // Generate calendar invite ICS
                const calendarInvite = this.generateCalendarInvite(orientation.candidateName, orientation.candidateEmail, orientation.orientationDate, orientation.orientationTime, orientation.timezone);
                // Send orientation email to candidate
                await EmailService_1.default.sendOrientationEmail(orientation.candidateEmail, orientation.candidateName, orientation.candidateId, orientation.orientationDate, orientation.orientationTime, "Our Company", "HR Team", "subicson.manickam@qeagle.com", orientation.timezone, calendarInvite);
                // Send notification to hiring manager
                await EmailService_1.default.sendHiringManagerNotification("mukeshkannansubbaiah18@gmail.com", // Hardcoded hiring manager
                "Hiring Manager", orientation.candidateName, orientation.candidateEmail, orientation.startDate, orientation.orientationDate);
                // Update status
                const schedules = this.getSchedules();
                const schedule = schedules.find((s) => s.id === orientation.id);
                if (schedule) {
                    schedule.status = "sent";
                    schedule.sentAt = new Date().toISOString();
                    this.saveSchedules(schedules);
                }
                console.log(`✅ Orientation email sent for ${orientation.candidateName}`);
                sent++;
            }
            catch (error) {
                console.error(`❌ Failed to send orientation for ${orientation.candidateName}:`, error);
                // Update status with error
                const schedules = this.getSchedules();
                const schedule = schedules.find((s) => s.id === orientation.id);
                if (schedule) {
                    schedule.status = "failed";
                    schedule.error = error.message;
                    this.saveSchedules(schedules);
                }
                failed++;
            }
        }
        console.log(`\n✅ Orientation processing complete: ${sent} sent, ${failed} failed\n`);
        return { sent, failed };
    }
    /**
     * Generate ICS calendar invite
     */
    generateCalendarInvite(candidateName, candidateEmail, orientationDate, orientationTime, timezone) {
        // Parse time
        const [timeHour, timeMin] = orientationTime.split(":").map(Number);
        // Create date-time string (simplified - in production use proper date-time format)
        const [year, month, day] = orientationDate.split("-").map(Number);
        // Generate ICS format (iCalendar)
        const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//HR Automation//Orientation Schedule//EN
CALSCALE:GREGORIAN
METHOD:REQUEST
BEGIN:VEVENT
UID:orientation-${orientationDate}-${candidateName.replace(/\s+/g, "-")}@company.com
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z
DTSTART:${year}${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}T${String(timeHour).padStart(2, "0")}${String(timeMin).padStart(2, "0")}00
DTEND:${year}${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}T${String(timeHour + 1).padStart(2, "0")}${String(timeMin).padStart(2, "0")}00
SUMMARY:Orientation Program - Welcome to the Team!
DESCRIPTION:Orientation Program Schedule for ${candidateName}
LOCATION:Office/Online
ORGANIZER;CN=HR Team:MAILTO:subicson.manickam@qeagle.com
ATTENDEE;CN="${candidateName}";ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:MAILTO:${candidateEmail}
STATUS:CONFIRMED
SEQUENCE:0
END:VEVENT
END:VCALENDAR`;
        return icsContent;
    }
    /**
     * Manually trigger orientation for a candidate (for immediate sending)
     */
    async triggerOrientationNow(candidateId) {
        const schedules = this.getSchedules();
        const schedule = schedules.find((s) => s.candidateId === candidateId);
        if (!schedule) {
            console.error(`❌ No schedule found for candidate ${candidateId}`);
            return false;
        }
        try {
            // Generate calendar invite
            const calendarInvite = this.generateCalendarInvite(schedule.candidateName, schedule.candidateEmail, schedule.orientationDate, schedule.orientationTime, schedule.timezone);
            // Send orientation email
            await EmailService_1.default.sendOrientationEmail(schedule.candidateEmail, schedule.candidateName, schedule.candidateId, schedule.orientationDate, schedule.orientationTime, "Our Company", "HR Team", "subicson.manickam@qeagle.com", schedule.timezone, calendarInvite);
            // Send notification to hiring manager
            await EmailService_1.default.sendHiringManagerNotification("mukeshkannansubbaiah18@gmail.com", "Hiring Manager", schedule.candidateName, schedule.candidateEmail, schedule.startDate, schedule.orientationDate);
            // Update status
            schedule.status = "sent";
            schedule.sentAt = new Date().toISOString();
            this.saveSchedules(schedules);
            console.log(`✅ Orientation triggered immediately for ${schedule.candidateName}`);
            return true;
        }
        catch (error) {
            console.error(`❌ Failed to trigger orientation:`, error);
            schedule.status = "failed";
            schedule.error = error.message;
            this.saveSchedules(schedules);
            return false;
        }
    }
    /**
     * Get schedule by candidate ID
     */
    getScheduleByCandidateId(candidateId) {
        const schedules = this.getSchedules();
        return schedules.find((s) => s.candidateId === candidateId) || null;
    }
    /**
     * Get all schedules
     */
    getAllSchedules() {
        return this.getSchedules();
    }
    /**
     * Get scheduler statistics
     */
    getStats() {
        const schedules = this.getSchedules();
        return {
            total: schedules.length,
            pending: schedules.filter((s) => s.status === "pending").length,
            sent: schedules.filter((s) => s.status === "sent").length,
            failed: schedules.filter((s) => s.status === "failed").length,
        };
    }
}
exports.default = new SchedulerService();
//# sourceMappingURL=SchedulerService.js.map