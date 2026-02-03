"use strict";
/**
 * Enterprise Background Verification System
 *
 * ENTERPRISE PATTERNS:
 * - Status enum used across all checks and cases (no custom statuses)
 * - FCRA-safe wording (no "fail", no "reject")
 * - Timeline-based UI (Sterling-style status progression)
 * - Audit trail for all state changes
 */
Object.defineProperty(exports, "__esModule", { value: true });
