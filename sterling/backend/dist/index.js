"use strict";
/**
 * Background Verification App - Main Server
 *
 * STEP 2 Endpoints:
 * - POST /api/cases/:id/checks — Update checkboxes
 * - GET /api/cases/:id — Get case
 * - GET /api/cases — List all cases
 *
 * STEP 3 Endpoint:
 * - POST /api/cases/:id/submit — Admin submit with decision
 *   Payload: { submittedBy: "admin@example.com" }
 *   Returns: Updated case with CLEARED or REVIEW_REQUIRED result
 *   Side effect: If CLEARED, calls Lever-Lite callback
 *
 * BGV Integration Endpoint (from Lever Lite):
 * - POST /api/bgv/candidates — Receive candidate for background check
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const cases_1 = __importDefault(require("./routes/cases"));
const bgv_1 = __importDefault(require("./routes/bgv"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5002;
// Middleware
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Routes
app.use("/api/cases", cases_1.default);
app.use("/api/bgv", bgv_1.default);
// Health check
app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});
// Start server
app.listen(PORT, () => {
    console.log(`✓ Verification App Backend running on http://localhost:${PORT}`);
    console.log(`✓ BGV Integration endpoint: POST /api/bgv/candidates`);
    console.log(`✓ All data treated as SENSITIVE`);
});
