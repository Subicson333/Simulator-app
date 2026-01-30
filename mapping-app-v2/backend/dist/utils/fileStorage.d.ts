export interface StoredRecord {
    id: string;
    type: 'setting' | 'mapping' | 'runlog';
    timestamp: string;
    data: Record<string, any>;
    status?: 'pending' | 'success' | 'failed' | 'processed';
    jiraIssueKey?: string;
    error?: string;
}
export declare class FileStorage {
    /**
     * Ensure the data directory and results.json file exist
     */
    private static ensureFileExists;
    /**
     * Read all records from results.json
     */
    static readAllRecords(): StoredRecord[];
    /**
     * Write records to results.json (atomic operation)
     */
    private static writeRecords;
    /**
     * Append a new record to results.json
     */
    static appendRecord(type: 'setting' | 'mapping' | 'runlog', data: Record<string, any>, id?: string): StoredRecord;
    /**
     * Get all records of a specific type
     */
    static getRecordsByType(type: 'setting' | 'mapping' | 'runlog'): StoredRecord[];
    /**
     * Get a single record by ID
     */
    static getRecordById(id: string): StoredRecord | null;
    /**
     * Update a record by ID
     */
    static updateRecord(id: string, updates: Partial<StoredRecord>): StoredRecord | null;
    /**
     * Delete a record by ID
     */
    static deleteRecord(id: string): boolean;
    /**
     * Replace all records of a type (for bulk operations)
     */
    static replaceByType(type: 'setting' | 'mapping' | 'runlog', newRecords: StoredRecord[]): void;
    /**
     * Get settings (single record)
     */
    static getSettings(): Record<string, any> | null;
    /**
     * Save settings (overwrites existing)
     */
    static saveSettings(data: Record<string, any>): StoredRecord;
    /**
     * Get all mappings
     */
    static getMappings(): Record<string, any>[];
    /**
     * Save all mappings (bulk replace)
     */
    static saveMappings(mappings: Record<string, any>[]): void;
    /**
     * Get all run logs
     */
    static getRunLogs(limit?: number): Record<string, any>[];
    /**
     * Create a new run log
     */
    static createRunLog(data: Record<string, any>, id?: string): StoredRecord;
    /**
     * Get a run log by ID
     */
    static getRunLogById(id: string): Record<string, any> | null;
    /**
     * Update a run log
     */
    static updateRunLog(id: string, updates: Record<string, any>): Record<string, any> | null;
}
//# sourceMappingURL=fileStorage.d.ts.map