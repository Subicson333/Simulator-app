"use strict";
/**
 * BGV Candidates API
 *
 * Receives candidates from Lever Lite when "Move to BGV" is clicked
 * Creates new background check cases in real-time
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const storage_1 = require("../storage");
const BackgroundCheckManager_1 = require("../services/BackgroundCheckManager");
const router = (0, express_1.Router)();
/**
 * POST /api/bgv/candidates
 * Receive a candidate from Lever Lite and create a new background check case
 *
 * Payload:
 * {
 *   "candidateId": "cand-017",
 *   "name": "Jennifer Lee",
 *   "email": "jennifer.lee@company.com",
 *   "role": "Staff Engineer",
 *   "location": "Nashville, TN",
 *   "startDate": "2026-04-01"
 * }
 */
router.post("/candidates", async (req, res) => {
    try {
        const { candidateId, name, email, role, location, startDate } = req.body;
        // Validate required fields
        if (!candidateId || !name || !email) {
            res.status(400).json({
                error: "Missing required fields",
                required: ["candidateId", "name", "email"]
            });
            return;
        }
        console.log(`📥 Received candidate from Lever Lite: ${name} (${candidateId})`);
        // Check if case already exists for this candidate
        const existingCases = storage_1.CaseStorage.getAllCases();
        const existingCase = existingCases.find(c => c.candidateId === candidateId);
        if (existingCase) {
            console.log(`⚠️ Case already exists for candidate ${candidateId}`);
            res.status(200).json({
                message: "Case already exists",
                case: existingCase
            });
            return;
        }
        // Generate a unique order ID - find the highest existing case number and increment
        let maxCaseNum = 0;
        existingCases.forEach(c => {
            const match = c.orderId.match(/case-(\d+)/);
            if (match) {
                const num = parseInt(match[1], 10);
                if (num > maxCaseNum)
                    maxCaseNum = num;
            }
        });
        const orderIdNum = maxCaseNum + 1;
        const orderId = `case-${String(orderIdNum).padStart(3, '0')}`;
        // Create the background check case
        const payload = {
            orderId,
            candidateId,
            candidateName: name,
            candidateEmail: email,
            startDate: startDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            owner: "manager@company.com",
        };
        const newCase = BackgroundCheckManager_1.BackgroundCheckManager.createNewCase(payload);
        // Add role and location to metadata (store in timeline for now)
        newCase.timeline.push({
            id: `evt-${Date.now()}`,
            timestamp: new Date().toISOString(),
            eventType: "STATUS_CHANGE",
            title: "Received from Lever Lite",
            description: `Role: ${role || 'N/A'}, Location: ${location || 'N/A'}`,
            actor: "lever-lite",
            metadata: { role, location, source: "lever-lite" }
        });
        storage_1.CaseStorage.saveCase(newCase);
        console.log(`✅ Created BGV case ${orderId} for ${name}`);
        res.status(201).json({
            success: true,
            message: "Background check case created",
            case: newCase
        });
    }
    catch (error) {
        console.error("❌ Error creating BGV case:", error);
        res.status(500).json({ error: error.message });
    }
});
/**
 * GET /api/bgv/candidates
 * List all candidates received from Lever Lite
 */
router.get("/candidates", async (req, res) => {
    try {
        const cases = storage_1.CaseStorage.getAllCases();
        // Filter to only show cases that came from Lever Lite (have candidateId)
        const leverLiteCases = cases.filter(c => c.candidateId && c.candidateId.startsWith("cand-"));
        res.json({
            count: leverLiteCases.length,
            cases: leverLiteCases
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
exports.default = router;
