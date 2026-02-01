import * as fs from 'fs';
import * as path from 'path';

const RESULTS_FILE = path.join(__dirname, '../../../results.json');
const DATA_DIR = path.dirname(RESULTS_FILE);

export interface StoredRecord {
  id: string;
  type: 'setting' | 'mapping' | 'runlog';
  timestamp: string;
  data: Record<string, any>;
  status?: 'pending' | 'success' | 'failed' | 'processed';
  jiraIssueKey?: string;
  error?: string;
}

export class FileStorage {
  /**
   * Ensure the data directory and results.json file exist
   */
  private static ensureFileExists(): void {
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
  static readAllRecords(): StoredRecord[] {
    this.ensureFileExists();

    try {
      const data = fs.readFileSync(RESULTS_FILE, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error reading results.json:', error);
      return [];
    }
  }

  /**
   * Write records to results.json (atomic operation)
   */
  private static writeRecords(records: StoredRecord[]): void {
    this.ensureFileExists();

    try {
      // Write to temp file first, then rename (atomic)
      const tempFile = RESULTS_FILE + '.tmp';
      fs.writeFileSync(tempFile, JSON.stringify(records, null, 2), 'utf-8');
      fs.renameSync(tempFile, RESULTS_FILE);
    } catch (error) {
      console.error('Error writing to results.json:', error);
      throw new Error('Failed to persist data to file');
    }
  }

  /**
   * Append a new record to results.json
   */
  static appendRecord(
    type: 'setting' | 'mapping' | 'runlog',
    data: Record<string, any>,
    id?: string
  ): StoredRecord {
    const records = this.readAllRecords();

    const record: StoredRecord = {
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
  static getRecordsByType(type: 'setting' | 'mapping' | 'runlog'): StoredRecord[] {
    const records = this.readAllRecords();
    return records.filter((r) => r.type === type);
  }

  /**
   * Get a single record by ID
   */
  static getRecordById(id: string): StoredRecord | null {
    const records = this.readAllRecords();
    return records.find((r) => r.id === id) || null;
  }

  /**
   * Update a record by ID
   */
  static updateRecord(id: string, updates: Partial<StoredRecord>): StoredRecord | null {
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
  static deleteRecord(id: string): boolean {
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
  static replaceByType(type: 'setting' | 'mapping' | 'runlog', newRecords: StoredRecord[]): void {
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
  static getSettings(): Record<string, any> | null {
    const settings = this.getRecordsByType('setting');
    return settings.length > 0 ? settings[settings.length - 1].data : null;
  }

  /**
   * Save settings (overwrites existing)
   */
  static saveSettings(data: Record<string, any>): StoredRecord {
    const existing = this.getRecordsByType('setting');

    if (existing.length > 0) {
      // Update existing settings
      return this.updateRecord(existing[existing.length - 1].id, {
        data,
        timestamp: new Date().toISOString(),
      })!;
    } else {
      // Create new settings
      return this.appendRecord('setting', data, 'settings');
    }
  }

  /**
   * Get all mappings
   */
  static getMappings(): Record<string, any>[] {
    const records = this.getRecordsByType('mapping');
    return records.map((r) => r.data);
  }

  /**
   * Save all mappings (bulk replace)
   */
  static saveMappings(mappings: Record<string, any>[]): void {
    const newRecords = mappings.map((data) => ({
      id: data.id || `map_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'mapping' as const,
      timestamp: new Date().toISOString(),
      data,
      status: 'success' as const,
    }));

    this.replaceByType('mapping', newRecords);
  }

  /**
   * Get all run logs
   */
  static getRunLogs(limit: number = 50): Record<string, any>[] {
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
  static createRunLog(data: Record<string, any>, id?: string): StoredRecord {
    const record = this.appendRecord('runlog', data, id);
    return record;
  }

  /**
   * Get a run log by ID
   */
  static getRunLogById(id: string): Record<string, any> | null {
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
  static updateRunLog(id: string, updates: Record<string, any>): Record<string, any> | null {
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
  static readFile(filename: string): any[] | null {
    const filepath = path.join(__dirname, '../../data', `${filename}.json`);

    try {
      if (!fs.existsSync(filepath)) {
        return null;
      }

      const data = fs.readFileSync(filepath, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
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
  static writeFile(filename: string, data: any[]): void {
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
    } catch (error) {
      console.error(`Error writing ${filename}.json:`, error);
      throw new Error(`Failed to write ${filename}.json`);
    }
  }
}
