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
exports.HireEventPersistence = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const HIRE_EVENTS_FILE = path.join(__dirname, '../../../data/hire-events.json');
class HireEventPersistence {
    /**
     * Ensure the data directory and file exist
     */
    static ensureFileExists() {
        const dir = path.dirname(HIRE_EVENTS_FILE);
        // Create directory if it doesn't exist
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        // Create file if it doesn't exist
        if (!fs.existsSync(HIRE_EVENTS_FILE)) {
            fs.writeFileSync(HIRE_EVENTS_FILE, '[]', 'utf-8');
        }
    }
    /**
     * Read all hire events from the JSON file
     */
    static readEvents() {
        this.ensureFileExists();
        try {
            const data = fs.readFileSync(HIRE_EVENTS_FILE, 'utf-8');
            return JSON.parse(data);
        }
        catch (error) {
            console.error('Error reading hire events file:', error);
            return [];
        }
    }
    /**
     * Write events to the JSON file
     */
    static writeEvents(events) {
        this.ensureFileExists();
        try {
            fs.writeFileSync(HIRE_EVENTS_FILE, JSON.stringify(events, null, 2), 'utf-8');
        }
        catch (error) {
            console.error('Error writing hire events file:', error);
            throw new Error('Failed to persist hire event');
        }
    }
    /**
     * Append a new hire event to the file
     */
    static appendEvent(eventData) {
        const events = this.readEvents();
        const newEvent = {
            timestamp: new Date().toISOString(),
            eventType: eventData.eventType || 'LEVER_HIRED',
            payload: eventData.payload || eventData,
            status: 'pending',
        };
        events.push(newEvent);
        this.writeEvents(events);
        console.log('✅ Hire event persisted:', newEvent.timestamp);
        return newEvent;
    }
    /**
     * Update an event's status after processing
     */
    static updateEventStatus(timestamp, status, jiraIssueKey, error) {
        const events = this.readEvents();
        const eventIndex = events.findIndex((e) => e.timestamp === timestamp);
        if (eventIndex !== -1) {
            events[eventIndex].status = status;
            if (jiraIssueKey)
                events[eventIndex].jiraIssueKey = jiraIssueKey;
            if (error)
                events[eventIndex].error = error;
            this.writeEvents(events);
            console.log(`📝 Event status updated: ${timestamp} -> ${status}`);
        }
    }
    /**
     * Get all pending events for retry
     */
    static getPendingEvents() {
        return this.readEvents().filter((e) => e.status === 'pending' || e.status === 'failed');
    }
}
exports.HireEventPersistence = HireEventPersistence;
//# sourceMappingURL=HireEventPersistence.js.map