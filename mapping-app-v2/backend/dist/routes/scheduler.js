"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const EmailHistoryService_1 = __importDefault(require("../services/EmailHistoryService"));
const SchedulerService_1 = __importDefault(require("../services/SchedulerService"));
const router = (0, express_1.Router)();
// ==================== EMAIL HISTORY ROUTES ====================
/**
 * GET /api/emails/history
 * Get all email records
 */
router.get("/history", (req, res) => {
    try {
        const emails = EmailHistoryService_1.default.getAll();
        res.json({
            success: true,
            count: emails.length,
            emails,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
/**
 * GET /api/emails/stats
 * Get email statistics
 */
router.get("/stats", (req, res) => {
    try {
        const stats = EmailHistoryService_1.default.getStats();
        res.json({
            success: true,
            stats,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
/**
 * GET /api/emails/candidate/:candidateId
 * Get emails for a specific candidate
 */
router.get("/candidate/:candidateId", (req, res) => {
    try {
        const { candidateId } = req.params;
        const emails = EmailHistoryService_1.default.getByCandidateId(candidateId);
        res.json({
            success: true,
            candidateId,
            count: emails.length,
            emails,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
/**
 * GET /api/emails/today
 * Get emails sent today
 */
router.get("/today", (req, res) => {
    try {
        const emails = EmailHistoryService_1.default.getSentToday();
        res.json({
            success: true,
            count: emails.length,
            emails,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
// ==================== SCHEDULER CONFIGURATION ROUTES ====================
/**
 * GET /api/scheduler/config
 * Get current scheduler configuration
 */
router.get("/config", (req, res) => {
    try {
        const config = SchedulerService_1.default.getConfig();
        res.json({
            success: true,
            config,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
/**
 * PUT /api/scheduler/config
 * Update scheduler configuration
 */
router.put("/config", (req, res) => {
    try {
        const { offsetDays, baseHour, autoSend } = req.body;
        // Validate input
        if (offsetDays !== undefined && (offsetDays < 1 || offsetDays > 30)) {
            return res.status(400).json({
                success: false,
                error: "offsetDays must be between 1 and 30",
            });
        }
        if (baseHour !== undefined && (baseHour < 0 || baseHour > 23)) {
            return res.status(400).json({
                success: false,
                error: "baseHour must be between 0 and 23",
            });
        }
        const updatedConfig = SchedulerService_1.default.updateConfig({
            offsetDays,
            baseHour,
            autoSend,
        });
        res.json({
            success: true,
            message: "Configuration updated successfully",
            config: updatedConfig,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
// ==================== ORIENTATION SCHEDULING ROUTES ====================
/**
 * GET /api/scheduler/schedules
 * Get all orientation schedules
 */
router.get("/schedules", (req, res) => {
    try {
        const schedules = SchedulerService_1.default.getAllSchedules();
        const stats = SchedulerService_1.default.getStats();
        res.json({
            success: true,
            stats,
            count: schedules.length,
            schedules,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
/**
 * GET /api/scheduler/schedule/:candidateId
 * Get orientation schedule for a specific candidate
 */
router.get("/schedule/:candidateId", (req, res) => {
    try {
        const { candidateId } = req.params;
        const schedule = SchedulerService_1.default.getScheduleByCandidateId(candidateId);
        if (!schedule) {
            return res.status(404).json({
                success: false,
                error: `No schedule found for candidate ${candidateId}`,
            });
        }
        res.json({
            success: true,
            schedule,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
/**
 * POST /api/scheduler/schedule
 * Create new orientation schedule
 */
router.post("/schedule", (req, res) => {
    try {
        const { candidateId, candidateName, candidateEmail, candidateLocation, startDate } = req.body;
        // Validate required fields
        if (!candidateId || !candidateName || !candidateEmail || !startDate) {
            return res.status(400).json({
                success: false,
                error: "Missing required fields: candidateId, candidateName, candidateEmail, startDate",
            });
        }
        const schedule = SchedulerService_1.default.scheduleOrientation(candidateId, candidateName, candidateEmail, candidateLocation || "Unknown", startDate);
        res.status(201).json({
            success: true,
            message: "Orientation scheduled successfully",
            schedule,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
/**
 * POST /api/scheduler/trigger/:candidateId
 * Manually trigger orientation email for a candidate (send immediately)
 */
router.post("/trigger/:candidateId", async (req, res) => {
    try {
        const { candidateId } = req.params;
        const success = await SchedulerService_1.default.triggerOrientationNow(candidateId);
        if (!success) {
            return res.status(500).json({
                success: false,
                error: `Failed to trigger orientation for candidate ${candidateId}`,
            });
        }
        const schedule = SchedulerService_1.default.getScheduleByCandidateId(candidateId);
        res.json({
            success: true,
            message: "Orientation email sent successfully",
            schedule,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
/**
 * GET /api/scheduler/stats
 * Get scheduler statistics
 */
router.get("/stats", (req, res) => {
    try {
        const stats = SchedulerService_1.default.getStats();
        res.json({
            success: true,
            stats,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
/**
 * POST /api/scheduler/process-due
 * Process and send all due orientation emails (for manual trigger or cron job)
 */
router.post("/process-due", async (req, res) => {
    try {
        const result = await SchedulerService_1.default.processDueOrientations();
        res.json({
            success: true,
            message: "Due orientations processed",
            result,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});
exports.default = router;
//# sourceMappingURL=scheduler.js.map