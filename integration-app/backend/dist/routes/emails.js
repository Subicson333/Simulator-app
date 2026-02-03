"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const EmailHistoryService_1 = __importDefault(require("../services/EmailHistoryService"));
const router = (0, express_1.Router)();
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
exports.default = router;
//# sourceMappingURL=emails.js.map