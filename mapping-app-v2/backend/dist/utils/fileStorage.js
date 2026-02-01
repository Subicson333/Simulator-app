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
exports.FileStorage = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const RESULTS_FILE = path.join(__dirname, '../../../results.json');
const DATA_DIR = path.dirname(RESULTS_FILE);
class FileStorage {
    /**
     * Ensure the data directory and results.json file exist
     */
    static ensureFileExists() {
        // Create directory if it doesn't exist
        if (!fs.existsSync(DATA_DIR)) {
            fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        // Create file if it doesn't exist with empty array
        if (!fs.existsSync(RESULTS_FILE)) {
            fs.writeFileSync(RESULTS_FILE, JSON.stringify([], null, 2), 'utf-8');
            console.log(`✓ Created ${RESULTS_FILE}`);
        }
    }
    /**
     * Read all records from results.json
     */
    static readAllRecords() {
        this.ensureFileExists();
        try {
            const data = fs.readFileSync(RESULTS_FILE, 'utf-8');
            return JSON.parse(data);
        }
        catch (error) {
            console.error('Error reading results.json:', error);
            return [];
        }
    }
    /**
     * Write records to results.json (atomic operation)
     */
    static writeRecords(records) {
        this.ensureFileExists();
        try {
            // Write to temp file first, then rename (atomic)
            const tempFile = RESULTS_FILE + '.tmp';
            fs.writeFileSync(tempFile, JSON.stringify(records, null, 2), 'utf-8');
            fs.renameSync(tempFile, RESULTS_FILE);
        }
        catch (error) {
            console.error('Error writing to results.json:', error);
            throw new Error('Failed to persist data to file');
        }
    }
    /**
     * Append a new record to results.json
     */
    static appendRecord(type, data, id) {
        const records = this.readAllRecords();
        const record = {
            id: id || `${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type,
            timestamp: new Date().toISOString(),
            data,
            status: 'pending',
        };
        records.push(record);
        this.writeRecords(records);
        console.log(`✓ Record appended: ${record.id}`);
        return record;
    }
    /**
     * Get all records of a specific type
     */
    static getRecordsByType(type) {
        const records = this.readAllRecords();
        return records.filter((r) => r.type === type);
    }
    /**
     * Get a single record by ID
     */
    static getRecordById(id) {
        const records = this.readAllRecords();
        return records.find((r) => r.id === id) || null;
    }
    /**
     * Update a record by ID
     */
    static updateRecord(id, updates) {
        const records = this.readAllRecords();
        const index = records.findIndex((r) => r.id === id);
        if (index === -1) {
            return null;
        }
        records[index] = {
            ...records[index],
            ...updates,
            timestamp: records[index].timestamp, // Preserve original timestamp
        };
        this.writeRecords(records);
        console.log(`✓ Record updated: ${id}`);
        return records[index];
    }
    /**
     * Delete a record by ID
     */
    static deleteRecord(id) {
        const records = this.readAllRecords();
        const index = records.findIndex((r) => r.id === id);
        if (index === -1) {
            return false;
        }
        records.splice(index, 1);
        this.writeRecords(records);
        console.log(`✓ Record deleted: ${id}`);
        return true;
    }
    /**
     * Replace all records of a type (for bulk operations)
     */
    static replaceByType(type, newRecords) {
        let records = this.readAllRecords();
        // Remove all records of the given type
        records = records.filter((r) => r.type !== type);
        // Add new records
        records.push(...newRecords);
        this.writeRecords(records);
        console.log(`✓ Replaced all ${type} records (${newRecords.length} items)`);
    }
    /**
     * Get settings (single record)
     */
    static getSettings() {
        const settings = this.getRecordsByType('setting');
        return settings.length > 0 ? settings[settings.length - 1].data : null;
    }
    /**
     * Save settings (overwrites existing)
     */
    static saveSettings(data) {
        const existing = this.getRecordsByType('setting');
        if (existing.length > 0) {
            // Update existing settings
            return this.updateRecord(existing[existing.length - 1].id, {
                data,
                timestamp: new Date().toISOString(),
            });
        }
        else {
            // Create new settings
            return this.appendRecord('setting', data, 'settings');
        }
    }
    /**
     * Get all mappings
     */
    static getMappings() {
        const records = this.getRecordsByType('mapping');
        return records.map((r) => r.data);
    }
    /**
     * Save all mappings (bulk replace)
     */
    static saveMappings(mappings) {
        const newRecords = mappings.map((data) => ({
            id: data.id || `map_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: 'mapping',
            timestamp: new Date().toISOString(),
            data,
            status: 'success',
        }));
        this.replaceByType('mapping', newRecords);
    }
    /**
     * Get all run logs
     */
    static getRunLogs(limit = 50) {
        const records = this.getRecordsByType('runlog');
        return records
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, limit)
            .map((r) => ({
            ...r.data,
            id: r.id,
            timestamp: r.timestamp,
        }));
    }
    /**
     * Create a new run log
     */
    static createRunLog(data, id) {
        const record = this.appendRecord('runlog', data, id);
        return record;
    }
    /**
     * Get a run log by ID
     */
    static getRunLogById(id) {
        const record = this.getRecordById(id);
        if (!record || record.type !== 'runlog') {
            return null;
        }
        return {
            ...record.data,
            id: record.id,
            timestamp: record.timestamp,
        };
    }
    /**
     * Update a run log
     */
    static updateRunLog(id, updates) {
        const record = this.updateRecord(id, {
            data: updates,
        });
        if (!record) {
            return null;
        }
        return {
            ...record.data,
            id: record.id,
            timestamp: record.timestamp,
        };
    }
    /**
     * Generic method to read a JSON file from the data directory
     * Used for feature-specific data files (e.g., orientation scheduling, hire events)
     *
     * @param filename File name (without .json extension)
     * @returns Array of records or null if file doesn't exist
     */
    static readFile(filename) {
        const filepath = path.join(__dirname, '../../data', `${filename}.json`);
        try {
            if (!fs.existsSync(filepath)) {
                return null;
            }
            const data = fs.readFileSync(filepath, 'utf-8');
            return JSON.parse(data);
        }
        catch (error) {
            console.error(`Error reading ${filename}.json:`, error);
            return null;
        }
    }
    /**
     * Generic method to write a JSON file to the data directory
     * Used for feature-specific data files
     *
     * @param filename File name (without .json extension)
     * @param data Array of records to write
     */
    static writeFile(filename, data) {
        const dataDir = path.join(__dirname, '../../data');
        const filepath = path.join(dataDir, `${filename}.json`);
        try {
            // Ensure data directory exists
            if (!fs.existsSync(dataDir)) {
                fs.mkdirSync(dataDir, { recursive: true });
            }
            // Write to temp file first, then rename (atomic)
            const tempFile = filepath + '.tmp';
            fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
            fs.renameSync(tempFile, filepath);
        }
        catch (error) {
            console.error(`Error writing ${filename}.json:`, error);
            throw new Error(`Failed to write ${filename}.json`);
        }
    }
}
exports.FileStorage = FileStorage;
//# sourceMappingURL=fileStorage.js.map