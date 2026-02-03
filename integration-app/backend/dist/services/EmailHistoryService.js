"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class EmailHistoryService {
    constructor() {
        this.historyFile = path.join(__dirname, "../../data/email-history.json");
        this.ensureDataDirectory();
        this.ensureHistoryFile();
    }
    ensureDataDirectory() {
        const dir = path.dirname(this.historyFile);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    }
    ensureHistoryFile() {
        if (!fs.existsSync(this.historyFile)) {
            fs.writeFileSync(this.historyFile, JSON.stringify([], null, 2));
        }
    }
    generateId() {
        return `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    logEmail(record) {
        const emails = this.getAll();
        const newRecord = {
            id: this.generateId(),
            ...record,
        };
        emails.push(newRecord);
        fs.writeFileSync(this.historyFile, JSON.stringify(emails, null, 2));
        console.log(`✉️ Email logged: ${record.recipientEmail} (${record.purpose})`);
        return newRecord;
    }
    getAll() {
        try {
            const data = fs.readFileSync(this.historyFile, "utf-8");
            return JSON.parse(data) || [];
        }
        catch (error) {
            console.error("Error reading email history:", error);
            return [];
        }
    }
    getByRecipient(email) {
        return this.getAll().filter((record) => record.recipientEmail === email);
    }
    getByCandidateId(candidateId) {
        return this.getAll().filter((record) => record.candidateId === candidateId);
    }
    updateStatus(emailId, status, error) {
        const emails = this.getAll();
        const index = emails.findIndex((e) => e.id === emailId);
        if (index === -1)
            return null;
        emails[index].status = status;
        if (error)
            emails[index].error = error;
        fs.writeFileSync(this.historyFile, JSON.stringify(emails, null, 2));
        return emails[index];
    }
    getSentToday() {
        const today = new Date().toISOString().split("T")[0];
        return this.getAll().filter((record) => record.sentAt.startsWith(today));
    }
    getStats() {
        const emails = this.getAll();
        return {
            total: emails.length,
            sent: emails.filter((e) => e.status === "sent").length,
            failed: emails.filter((e) => e.status === "failed").length,
            pending: emails.filter((e) => e.status === "pending").length,
        };
    }
}
exports.default = new EmailHistoryService();
//# sourceMappingURL=EmailHistoryService.js.map