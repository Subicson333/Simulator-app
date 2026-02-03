"use strict";
/**
 * File-based storage for background check cases
 * Treats all data as SENSITIVE
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CaseStorage = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const CASES_DIR = path_1.default.join(__dirname, "../data");
const CASE_FILE_PATTERN = "background_check_case_*.json";
class CaseStorage {
    /**
     * Get single case by ID
     */
    static getCase(caseId) {
        const filePath = this.getCaseFilePath(caseId);
        try {
            if (!fs_1.default.existsSync(filePath)) {
                return null;
            }
            const content = fs_1.default.readFileSync(filePath, "utf-8");
            return JSON.parse(content);
        }
        catch (error) {
            console.error(`Error reading case ${caseId}:`, error);
            return null;
        }
    }
    /**
     * Find case by ID (alias for getCase for consistency)
     */
    static findCaseById(caseId) {
        return this.getCase(caseId);
    }
    /**
     * Save case to file
     */
    static saveCase(caseData) {
        const filePath = this.getCaseFilePath(caseData.caseId);
        // Ensure directory exists
        if (!fs_1.default.existsSync(CASES_DIR)) {
            fs_1.default.mkdirSync(CASES_DIR, { recursive: true });
        }
        try {
            fs_1.default.writeFileSync(filePath, JSON.stringify(caseData, null, 2), "utf-8");
        }
        catch (error) {
            console.error(`Error saving case ${caseData.caseId}:`, error);
            throw new Error(`Failed to save case: ${error}`);
        }
    }
    /**
     * Get all cases
     */
    static getAllCases() {
        try {
            if (!fs_1.default.existsSync(CASES_DIR)) {
                return [];
            }
            const files = fs_1.default.readdirSync(CASES_DIR);
            const cases = [];
            for (const file of files) {
                if (file.startsWith("background_check_case_") && file.endsWith(".json")) {
                    const filePath = path_1.default.join(CASES_DIR, file);
                    const content = fs_1.default.readFileSync(filePath, "utf-8");
                    cases.push(JSON.parse(content));
                }
            }
            return cases;
        }
        catch (error) {
            console.error("Error reading cases:", error);
            return [];
        }
    }
    /**
     * Create new case
     */
    static createCase(data) {
        const caseData = {
            ...data,
            securityClassification: "SENSITIVE",
        };
        this.saveCase(caseData);
        return caseData;
    }
    static getCaseFilePath(caseId) {
        return path_1.default.join(CASES_DIR, `background_check_case_${caseId}.json`);
    }
}
exports.CaseStorage = CaseStorage;
