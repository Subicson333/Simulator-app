// Mapping App - Orientation Scheduling Models
// File: backend/src/models/OrientationSchedule.ts

export interface OrientationSchedule {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidateTimezone: string;
  startDate: string; // YYYY-MM-DD (from real-time capture)
  orientationDate: string; // YYYY-MM-DD (calculated as startDate - offset)
  orientationOffset: number; // days prior to start (default: 7)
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
  timeSlot: string; // "9:30 – 10:15"
  session: string; // "Documentation Verification"
}

export const ORIENTATION_AGENDA: OrientationAgenda[] = [
  { timeSlot: "9:30 – 10:15", session: "Documentation Verification" },
  { timeSlot: "10:15 – 10:45", session: "HR Policies & Compliance" },
  { timeSlot: "10:45 – 11:00", session: "Break" },
  { timeSlot: "11:00 – 12:00", session: "Company Overview & Culture" },
  { timeSlot: "12:00 – 1:00", session: "Lunch" },
  { timeSlot: "1:00 – 2:00", session: "Team Introduction" },
  { timeSlot: "2:00 – 3:00", session: "Role & Project Overview" },
  { timeSlot: "3:00 – 3:15", session: "Break" },
  { timeSlot: "3:15 – 4:30", session: "Tools & Access Setup" },
  { timeSlot: "4:30 – 5:30", session: "Buddy Intro & Q&A" },
  { timeSlot: "5:30 – 6:00", session: "Wrap-Up & Next Steps" },
];

export const SUPPORTED_TIMEZONES = {
  IST: "Asia/Kolkata",
  EST: "America/New_York",
  CST: "America/Chicago",
  MST: "America/Denver",
  PST: "America/Los_Angeles",
  AKST: "America/Anchorage",
  HST: "Pacific/Honolulu",
};

export interface TimezoneConfig {
  code: string;
  label: string;
  offset: number;
}
