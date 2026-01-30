"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RunLogsService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const fileStorage_1 = require("../utils/fileStorage");
class RunLogsService {
    static generateRunId() {
        return `run_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    static generatePayloadHash(payload) {
        return crypto_1.default.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
    }
    static async createRunLog(payload, status, onboardingIssueKey, error, jiraResponse) {
        const runId = this.generateRunId();
        const payloadHash = this.generatePayloadHash(payload);
        const logData = {
            runId,
            status,
            onboardingIssueKey,
            error,
            payloadHash,
            payload,
            jiraResponse,
        };
        const record = fileStorage_1.FileStorage.createRunLog(logData, runId);
        return {
            id: record.id,
            ...logData,
            timestamp: record.timestamp,
        };
    }
    static async getRunLogs(limit = 50) {
        return fileStorage_1.FileStorage.getRunLogs(limit);
    }
    static async getRunLogById(runId) {
        const log = fileStorage_1.FileStorage.getRunLogById(runId);
        return log;
    }
    static async getRunLogByIssueKey(issueKey) {
        const logs = await this.getRunLogs(100);
        return logs.find((log) => log.onboardingIssueKey === issueKey) || null;
    }
    static async updateRunLog(runId, updates) {
        const updated = fileStorage_1.FileStorage.updateRunLog(runId, updates);
        return updated;
    }
}
exports.RunLogsService = RunLogsService;
//# sourceMappingURL=RunLogsService.js.map