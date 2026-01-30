"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.memoryStore = exports.InMemoryStorage = void 0;
// In-memory storage fallback for when MongoDB is unavailable
class InMemoryStorage {
    constructor() {
        this.settings = {
            jiraBaseUrl: '',
            jiraUserEmail: '',
            jiraApiToken: '',
            jiraProjectKey: '',
            jiraIssueTypeOnboarding: 'New Hire Onboarding Request',
            teamsWebhookUrl: '',
            notifyMode: 'log',
        };
        this.mappings = new Map();
        this.runLogs = new Map();
    }
    // Settings
    getSettings() {
        return this.settings;
    }
    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        return this.settings;
    }
    // Mappings
    getAllMappings() {
        return Array.from(this.mappings.values());
    }
    saveMappings(mappings) {
        this.mappings.clear();
        mappings.forEach((m) => this.mappings.set(m.id, m));
        return mappings;
    }
    getMapping(id) {
        return this.mappings.get(id);
    }
    updateMapping(id, data) {
        const existing = this.mappings.get(id);
        if (!existing)
            return null;
        const updated = { ...existing, ...data };
        this.mappings.set(id, updated);
        return updated;
    }
    deleteMapping(id) {
        this.mappings.delete(id);
    }
    // Run Logs
    getRunLogs(limit = 50) {
        return Array.from(this.runLogs.values())
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, limit);
    }
    addRunLog(log) {
        this.runLogs.set(log.runId, log);
        return log;
    }
    getRunLog(runId) {
        return this.runLogs.get(runId);
    }
}
exports.InMemoryStorage = InMemoryStorage;
exports.memoryStore = new InMemoryStorage();
//# sourceMappingURL=storage.js.map