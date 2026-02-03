"use strict";
// Mapping App - Orientation Scheduling Models
// File: backend/src/models/OrientationSchedule.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.SUPPORTED_TIMEZONES = exports.ORIENTATION_AGENDA = void 0;
exports.ORIENTATION_AGENDA = [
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
exports.SUPPORTED_TIMEZONES = {
    IST: "Asia/Kolkata",
    EST: "America/New_York",
    CST: "America/Chicago",
    MST: "America/Denver",
    PST: "America/Los_Angeles",
    AKST: "America/Anchorage",
    HST: "Pacific/Honolulu",
};
//# sourceMappingURL=OrientationSchedule.js.map