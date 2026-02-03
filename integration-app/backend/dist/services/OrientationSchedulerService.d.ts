import { OrientationSchedule, OrientationEmailTrack } from "../models/OrientationSchedule";
export declare class OrientationSchedulerService {
    private static schedules;
    private static emailTracks;
    /**
     * Detect candidate timezone via geocoding API
     * Falls back to America/New_York if detection fails
     */
    static detectCandidateTimezone(candidateLocation?: string): Promise<string>;
    /**
     * Schedule orientation based on real-time start date
     * Calculates orientation date as (startDate - offset)
     */
    static scheduleOrientation(candidateId: string, candidateName: string, candidateEmail: string, candidateLocation: string, startDate: string, // YYYY-MM-DD from real-time capture
    orientationOffset?: number): Promise<OrientationSchedule>;
    /**
     * Validate orientation falls within business hours 9:30 AM - 6:00 PM
     */
    static isWithinBusinessHours(timezone: string): boolean;
    /**
     * Generate orientation email HTML
     */
    static generateOrientationEmailHTML(schedule: OrientationSchedule): string;
    /**
     * Track outgoing emails
     */
    static trackEmail(orientationScheduleId: string, candidateId: string, recipientName: string, recipientEmail: string, role: "Candidate" | "HiringManager" | "HR" | "HR_Onboarding", emailType: string, subject: string, deliveryStatus: "sent" | "delivered" | "failed"): OrientationEmailTrack;
    /**
     * Get all email tracks for a candidate
     */
    static getEmailTracks(candidateId: string): OrientationEmailTrack[];
    /**
     * Get orientation schedule
     */
    static getSchedule(scheduleId: string): OrientationSchedule | null;
    /**
     * Update schedule status
     */
    static updateScheduleStatus(scheduleId: string, status: "scheduled" | "calendar_sent" | "email_sent" | "completed" | "failed", error?: string): OrientationSchedule | null;
    /**
     * Get all schedules (for admin dashboard)
     */
    static getAllSchedules(): OrientationSchedule[];
    /**
     * Fail silently if start date is missing
     */
    static handleMissingStartDate(candidateId: string, candidateName: string): void;
}
//# sourceMappingURL=OrientationSchedulerService.d.ts.map