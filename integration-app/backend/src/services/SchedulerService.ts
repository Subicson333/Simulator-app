import * as fs from "fs";
import * as path from "path";
import EmailService from "./EmailService";
import TimezoneService from "./TimezoneService";
import TeamsMeetingService from "./TeamsMeetingService";
import OutlookService from "./OutlookService";

export interface ScheduleConfig {
  offsetDays: number; // Days before start date
  baseHour: number; // Hour of day (0-23)
  autoSend: boolean;
}

export interface ScheduledOrientation {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidateLocation: string;
  startDate: string; // YYYY-MM-DD
  orientationDate: string; // YYYY-MM-DD (same as startDate)
  orientationTime: string; // HH:MM
  timezone: string;
  status: "pending" | "ready" | "sent" | "failed";
  scheduledAt: string; // When it was scheduled
  sentAt?: string; // When it was actually sent
  error?: string;
}

class SchedulerService {
  private scheduleFile = path.join(__dirname, "../../data/orientation-schedules.json");
  private configFile = path.join(__dirname, "../../data/scheduler-config.json");
  private config: ScheduleConfig = {
    offsetDays: 7,
    baseHour: 10,
    autoSend: true,
  };

  constructor() {
    this.ensureDataDirectory();
    this.loadConfig();
  }

  private ensureDataDirectory() {
    const dir = path.dirname(this.scheduleFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  private loadConfig() {
    try {
      if (fs.existsSync(this.configFile)) {
        const data = fs.readFileSync(this.configFile, "utf-8");
        this.config = JSON.parse(data);
      } else {
        this.saveConfig();
      }
    } catch (error) {
      console.error("Error loading scheduler config:", error);
    }
  }

  private saveConfig() {
    fs.writeFileSync(this.configFile, JSON.stringify(this.config, null, 2));
  }

  updateConfig(config: Partial<ScheduleConfig>): ScheduleConfig {
    this.config = { ...this.config, ...config };
    this.saveConfig();
    console.log("📅 Scheduler config updated:", this.config);
    return this.config;
  }

  getConfig(): ScheduleConfig {
    return this.config;
  }

  private generateId(): string {
    return `schedule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getSchedules(): ScheduledOrientation[] {
    try {
      if (!fs.existsSync(this.scheduleFile)) {
        return [];
      }
      const data = fs.readFileSync(this.scheduleFile, "utf-8");
      return JSON.parse(data) || [];
    } catch (error) {
      console.error("Error reading schedules:", error);
      return [];
    }
  }

  private saveSchedules(schedules: ScheduledOrientation[]) {
    fs.writeFileSync(this.scheduleFile, JSON.stringify(schedules, null, 2));
  }

  private parseDateOnly(input: string): Date {
    if (!input) {
      return new Date(NaN);
    }

    if (input.includes("T")) {
      return new Date(input);
    }

    return new Date(`${input}T00:00:00Z`);
  }

  private normalizeToUTCStart(date: Date): Date {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  }

  /**
   * Schedule an orientation for a candidate with 7-day smart trigger logic
   * 
   * Rules:
   * - Orientation date = Start date (always)
   * - If start date > 7 days away: Schedule email to send 7 days before start date
   * - If start date ≤ 7 days away: Send immediately
   */
  async scheduleOrientation(
    candidateId: string,
    candidateName: string,
    candidateEmail: string,
    candidateLocation: string,
    startDate: string // YYYY-MM-DD
  ): Promise<ScheduledOrientation> {
    const schedules = this.getSchedules();

    // Check if already scheduled
    const existing = schedules.find((s) => s.candidateId === candidateId);
    if (existing) {
      const triggerDays = this.config.offsetDays ?? 7;

      if (existing.startDate !== startDate) {
        console.log(`   🔁 Existing schedule found with different start date. Updating schedule...`);

        const startRaw = this.parseDateOnly(startDate);
        if (Number.isNaN(startRaw.getTime())) {
          throw new Error(`Invalid start date: ${startDate}`);
        }

        const start = this.normalizeToUTCStart(startRaw);
        const todayUTC = this.normalizeToUTCStart(new Date());
        const daysUntilStart = Math.ceil(
          (start.getTime() - todayUTC.getTime()) / (1000 * 60 * 60 * 24)
        );

        // 🌍 Resolve timezone from location using new API
        let timezone = await TimezoneService.getTimezoneFromLocation(candidateLocation);
        if (!timezone) {
          console.warn(`   ⚠️ Could not resolve timezone for ${candidateLocation}, using America/New_York`);
          timezone = "America/New_York";
        }

        // Calculate orientation time in candidate's local timezone
        const orientationDateTime = new Date(startDate);
        orientationDateTime.setHours(this.config.baseHour, 0, 0, 0);
        
        const localTime = TimezoneService.convertToLocalTime(orientationDateTime, timezone);
        const orientationTime = localTime.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
          timeZone: timezone
        });

        const shouldSendImmediately = daysUntilStart <= triggerDays;

        existing.candidateName = candidateName;
        existing.candidateEmail = candidateEmail;
        existing.candidateLocation = candidateLocation;
        existing.startDate = startDate;
        existing.orientationDate = startDate;
        existing.orientationTime = orientationTime;
        existing.timezone = timezone;
        existing.status = shouldSendImmediately ? "ready" : "pending";
        existing.scheduledAt = new Date().toISOString();
        existing.sentAt = undefined;
        existing.error = undefined;

        this.saveSchedules(schedules);

        console.log(`✅ Orientation schedule updated for ${candidateName}`);
        console.log(`   Status: ${existing.status} ${shouldSendImmediately ? '(will send immediately)' : `(will send ${triggerDays} days before start)`}`);

        return existing;
      }

      if (existing.status === "pending") {
        const startRaw = this.parseDateOnly(existing.startDate);
        if (!Number.isNaN(startRaw.getTime())) {
          const start = this.normalizeToUTCStart(startRaw);
          const todayUTC = this.normalizeToUTCStart(new Date());
          const daysUntilStart = Math.ceil(
            (start.getTime() - todayUTC.getTime()) / (1000 * 60 * 60 * 24)
          );

          if (daysUntilStart <= triggerDays) {
            existing.status = "ready";
            existing.error = undefined;
            this.saveSchedules(schedules);
            console.log(`✅ Orientation marked READY for ${candidateName} (within ${triggerDays} days)`);
          }
        }
      }

      return existing;
    }

    // Parse dates as UTC to avoid timezone offset issues
    const startRaw = this.parseDateOnly(startDate);
    if (Number.isNaN(startRaw.getTime())) {
      throw new Error(`Invalid start date: ${startDate}`);
    }

    const start = this.normalizeToUTCStart(startRaw);
    const todayUTC = this.normalizeToUTCStart(new Date());

    // Calculate days until start date
    const daysUntilStart = Math.ceil(
      (start.getTime() - todayUTC.getTime()) / (1000 * 60 * 60 * 24)
    );

    const triggerDays = this.config.offsetDays ?? 7;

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

    if (daysUntilStart > triggerDays) {
      // More than N days away: Email will send N days before start date
      shouldSendImmediately = false;
      console.log(`   ⏳ Email scheduled to send ${triggerDays} days before start date`);
      console.log(`   📅 Orientation Date: ${orientationDate} (on start date)`);
    } else {
      // N days or less: Send email immediately
      shouldSendImmediately = true;
      console.log(`   📧 Email will send IMMEDIATELY (start date within ${triggerDays} days)`);
      console.log(`   📅 Orientation Date: ${orientationDate} (on start date)`);
    }

    // 🌍 Resolve timezone from location using new API
    let timezone = await TimezoneService.getTimezoneFromLocation(candidateLocation);
    if (!timezone) {
      console.warn(`   ⚠️ Could not resolve timezone for ${candidateLocation}, using America/New_York`);
      timezone = "America/New_York";
    }
    
    console.log(`   🌍 Candidate Timezone: ${timezone}`);

    // Calculate orientation time in candidate's local timezone
    const orientationDateTime = new Date(startDate);
    orientationDateTime.setHours(this.config.baseHour, 0, 0, 0);
    
    const localTime = TimezoneService.convertToLocalTime(orientationDateTime, timezone);
    const orientationTime = localTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: timezone
    });
    
    console.log(`   ⏰ Orientation Time: ${orientationTime} (${timezone})`);

    const schedule: ScheduledOrientation = {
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
  getPendingOrientations(): ScheduledOrientation[] {
    const schedules = this.getSchedules();
    return schedules.filter((s) => s.status === "pending");
  }

  /**
   * Get orientations that are ready to send (immediate or due)
   * Includes:
   * - Status "ready" (within 7 days, should send immediately)
   * - Status "pending" where we've reached 7 days before start date
   */
  getDueOrientations(): ScheduledOrientation[] {
    const schedules = this.getSchedules();
    const todayUTC = this.normalizeToUTCStart(new Date());
    const triggerDays = this.config.offsetDays ?? 7;

    return schedules.filter((s) => {
      // Ready status: should send immediately
      if (s.status === "ready") {
        console.log(`   📧 Found READY schedule: ${s.candidateName} - will send now`);
        return true;
      }

      // Pending status: check if today is >= 7 days before start date
      if (s.status === "pending") {
        const startRaw = this.parseDateOnly(s.startDate);
        if (Number.isNaN(startRaw.getTime())) {
          return false;
        }

        const start = this.normalizeToUTCStart(startRaw);
        
        // Calculate the send date (N days before start)
        const sendDate = new Date(start);
        sendDate.setUTCDate(sendDate.getUTCDate() - triggerDays);
        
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
  async processDueOrientations(): Promise<{ sent: number; failed: number }> {
    const dueOrientations = this.getDueOrientations();
    let sent = 0;
    let failed = 0;

    console.log(`\n⏰ Processing ${dueOrientations.length} due orientation(s)...`);

    for (const orientation of dueOrientations) {
      try {
        // Generate calendar invite ICS
        const calendarInvite = this.generateCalendarInvite(
          orientation.candidateName,
          orientation.candidateEmail,
          orientation.orientationDate,
          orientation.orientationTime,
          orientation.timezone
        );

        // Send orientation email to candidate
        await EmailService.sendOrientationEmail(
          orientation.candidateEmail,
          orientation.candidateName,
          orientation.candidateId,
          orientation.orientationDate,
          orientation.orientationTime,
          "Our Company",
          "HR Team",
          "subicson.manickam@qeagle.com",
          orientation.timezone,
          calendarInvite
        );

        // Send notification to hiring manager
        await EmailService.sendHiringManagerNotification(
          "mukeshkannansubbaiah18@gmail.com", // Hardcoded hiring manager
          "Hiring Manager",
          orientation.candidateName,
          orientation.candidateEmail,
          orientation.startDate,
          orientation.orientationDate
        );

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
      } catch (error: any) {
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
  private generateCalendarInvite(
    candidateName: string,
    candidateEmail: string,
    orientationDate: string,
    orientationTime: string,
    timezone: string,
    teamsLink?: string
  ): string {
    // Parse time
    const [timeHour, timeMin] = orientationTime.split(":").map(Number);

    // Create date-time string (simplified - in production use proper date-time format)
    const [year, month, day] = orientationDate.split("-").map(Number);

    // Add Teams link to description if available
    const description = teamsLink
      ? `Orientation Program Schedule for ${candidateName}\\n\\nJoin Teams Meeting: ${teamsLink}`
      : `Orientation Program Schedule for ${candidateName}`;

    // Generate ICS format (iCalendar)
    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//HR Automation//Orientation Schedule//EN
CALSCALE:GREGORIAN
METHOD:REQUEST
BEGIN:VEVENT
UID:orientation-${orientationDate}-${candidateName.replace(/\s+/g, "-")}@company.com
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z
DTSTART:${year}${String(month).padStart(2, "0")}${String(day).padStart(
      2,
      "0"
    )}T${String(timeHour).padStart(2, "0")}${String(timeMin).padStart(2, "0")}00
DTEND:${year}${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}T${String(
      timeHour + 1
    ).padStart(2, "0")}${String(timeMin).padStart(2, "0")}00
SUMMARY:Orientation Program - Welcome to the Team!
DESCRIPTION:${description}
LOCATION:${teamsLink ? "Microsoft Teams Meeting" : "Office/Online"}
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
  async triggerOrientationNow(candidateId: string): Promise<boolean> {
    const schedules = this.getSchedules();
    const schedule = schedules.find((s) => s.candidateId === candidateId);

    if (!schedule) {
      console.error(`❌ No schedule found for candidate ${candidateId}`);
      return false;
    }

    try {
      let teamsLink: string | undefined;
      let teamsError: string | undefined;
      let eventId: string | undefined;

      // 🎯 STEP 1: Create Outlook calendar event
      try {
        console.log(`\n📅 Creating Outlook calendar event for ${schedule.candidateName}...`);
        
        const [year, month, day] = schedule.orientationDate.split("-").map(Number);
        const [hour, minute] = schedule.orientationTime.split(":").map(Number);
        
        const startDateTime = new Date(year, month - 1, day, hour, minute);
        const endDateTime = new Date(startDateTime.getTime() + 60 * 60 * 1000); // 1 hour later
        
        // Format for Outlook API
        const formatDateTime = (date: Date): string => {
          return date.toISOString();
        };
        
        // Create the event in Outlook calendar
        const client = await OutlookService['initializeGraphClient']();
        const config = {
          pxOpsCalendarEmail: process.env.PXOPS_CALENDAR_EMAIL || '',
          orientationSessionsCalendarId: process.env.ORIENTATION_SESSIONS_CALENDAR_ID || 'primary'
        };
        
        const calendarId = config.orientationSessionsCalendarId === 'primary' 
          ? 'calendar' 
          : `calendars/${config.orientationSessionsCalendarId}`;
        
        const eventPayload = {
          subject: `Orientation - ${schedule.candidateName}`,
          body: {
            contentType: "HTML",
            content: `<h2>Orientation Session</h2><p>Candidate: ${schedule.candidateName}</p><p>Email: ${schedule.candidateEmail}</p><p>Location: ${schedule.candidateLocation}</p>`
          },
          start: {
            dateTime: formatDateTime(startDateTime),
            timeZone: schedule.timezone
          },
          end: {
            dateTime: formatDateTime(endDateTime),
            timeZone: schedule.timezone
          },
          location: {
            displayName: schedule.candidateLocation || "Virtual"
          },
          attendees: [
            {
              emailAddress: {
                address: schedule.candidateEmail,
                name: schedule.candidateName
              },
              type: "required"
            }
          ],
          isOnlineMeeting: true,
          onlineMeetingProvider: "teamsForBusiness"
        };
        
        const createdEvent = await client
          .api(`/users/${config.pxOpsCalendarEmail}/${calendarId}/events`)
          .post(eventPayload);
        
        eventId = createdEvent.id;
        console.log(`✅ Outlook calendar event created: ${eventId}`);
        
        // Get Teams link from created event
        if (createdEvent.onlineMeeting?.joinUrl) {
          teamsLink = createdEvent.onlineMeeting.joinUrl;
          console.log(`✅ Teams link from Outlook event: ${teamsLink}`);
        }
      } catch (error: any) {
        console.warn(`⚠️ Outlook calendar event creation failed: ${error.message}`);
        console.warn(`   Continuing without calendar event...`);
      }

      // 🎯 STEP 2: Create standalone Teams meeting if not already created
      if (!teamsLink && TeamsMeetingService.isConfigured()) {
        console.log(`\n📅 Creating standalone Teams meeting for ${schedule.candidateName}...`);
        
        const teamsResult = await TeamsMeetingService.createOrientationMeeting({
          candidateId: schedule.candidateId,
          candidateName: schedule.candidateName,
          candidateEmail: schedule.candidateEmail,
          candidateLocation: schedule.candidateLocation,
          startDate: schedule.startDate,
          meetingDuration: 60, // 1 hour
        });

        if (teamsResult.success && teamsResult.teamsLink) {
          teamsLink = teamsResult.teamsLink;
          console.log(`✅ Teams meeting created: ${teamsLink}`);
        } else {
          teamsError = teamsResult.error;
          console.warn(`⚠️ Teams meeting creation failed: ${teamsError}`);
          console.warn(`   Continuing with email without Teams link...`);
        }
      } else if (!teamsLink) {
        console.log(`ℹ️  Teams integration not configured - skipping meeting creation`);
      }

      // 🎯 STEP 3: Generate calendar invite
      const calendarInvite = this.generateCalendarInvite(
        schedule.candidateName,
        schedule.candidateEmail,
        schedule.orientationDate,
        schedule.orientationTime,
        schedule.timezone,
        teamsLink
      );

      // 🎯 STEP 4: Send orientation email with Teams link
      await EmailService.sendOrientationEmail(
        schedule.candidateEmail,
        schedule.candidateName,
        schedule.candidateId,
        schedule.orientationDate,
        schedule.orientationTime,
        "Our Company",
        "HR Team",
        "subicson.manickam@qeagle.com",
        schedule.timezone,
        calendarInvite,
        teamsLink // Pass Teams link to email template
      );

      // 🎯 STEP 5: Send notification to hiring manager
      await EmailService.sendHiringManagerNotification(
        "mukeshkannansubbaiah18@gmail.com",
        "Hiring Manager",
        schedule.candidateName,
        schedule.candidateEmail,
        schedule.startDate,
        schedule.orientationDate
      );

      // Update status
      schedule.status = "sent";
      schedule.sentAt = new Date().toISOString();
      this.saveSchedules(schedules);

      console.log(`✅ Orientation triggered immediately for ${schedule.candidateName}`);
      if (eventId) {
        console.log(`   📅 Outlook calendar event created: ${eventId}`);
      }
      if (teamsLink) {
        console.log(`   📅 Teams link included in email`);
      }
      return true;
    } catch (error: any) {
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
  getScheduleByCandidateId(candidateId: string): ScheduledOrientation | null {
    const schedules = this.getSchedules();
    return schedules.find((s) => s.candidateId === candidateId) || null;
  }

  /**
   * Get all schedules
   */
  getAllSchedules(): ScheduledOrientation[] {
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

export default new SchedulerService();
