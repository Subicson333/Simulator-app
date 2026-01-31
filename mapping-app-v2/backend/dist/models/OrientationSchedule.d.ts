export interface OrientationSchedule {
    id: string;
    candidateId: string;
    candidateName: string;
    candidateEmail: string;
    candidateTimezone: string;
    startDate: string;
    orientationDate: string;
    orientationOffset: number;
    status: "scheduled" | "calendar_sent" | "email_sent" | "completed" | "failed";
    calendarInviteSent: boolean;
    calendarInviteSentAt?: string;
    emailSent: boolean;
    emailSentAt?: string;
    emailTrackingId?: string;
    lastError?: string;
    createdAt: string;
    updatedAt: string;
}
export interface OrientationEmailTrack {
    id: string;
    orientationScheduleId: string;
    candidateId: string;
    recipientName: string;
    recipientEmail: string;
    role: "Candidate" | "HiringManager" | "HR" | "HR_Onboarding";
    emailType: "orientation_schedule" | "calendar_invite" | "reminder" | "post_orientation";
    subject: string;
    sentAt: string;
    deliveryStatus: "sent" | "delivered" | "bounced" | "failed";
    deliveryTimestamp?: string;
    errorMessage?: string;
    createdAt: string;
}
export interface OrientationAgenda {
    timeSlot: string;
    session: string;
}
export declare const ORIENTATION_AGENDA: OrientationAgenda[];
export declare const SUPPORTED_TIMEZONES: {
    IST: string;
    EST: string;
    CST: string;
    MST: string;
    PST: string;
    AKST: string;
    HST: string;
};
export interface TimezoneConfig {
    code: string;
    label: string;
    offset: number;
}
//# sourceMappingURL=OrientationSchedule.d.ts.map