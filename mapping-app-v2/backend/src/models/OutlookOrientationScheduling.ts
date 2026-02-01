/**
 * Outlook Orientation Scheduling Model
 * 
 * This model represents orientation scheduling data for the Outlook calendar integration.
 * It stores information about new hire orientation assignments to Outlook calendar events.
 * 
 * Data is persisted in JSON format using the FileStorage utility.
 * File: outlook-orientation-scheduling.json
 * 
 * Database-equivalent table structure:
 * - id (primary key)
 * - hire_id (foreign key to candidate/hire)
 * - start_date (hire's actual start date)
 * - schedule_trigger_date (date when orientation should be scheduled, typically start_date - 7 days)
 * - status (pending | scheduled | failed | full)
 * - orientation_session_id (Outlook event ID)
 * - outlook_event_id (same as orientation_session_id)
 * - created_at (timestamp)
 * - scheduled_at (timestamp when successfully scheduled)
 * - error_message (if status is failed)
 * 
 * Indexes (conceptual, implemented via filtering):
 * - (schedule_trigger_date, status) for job scheduler queries
 * - (hire_id) for hire-specific lookups
 */

import { FileStorage } from '../utils/fileStorage';

/**
 * Orientation scheduling status enum
 */
export enum OrientationSchedulingStatus {
  PENDING = 'pending',        // Waiting to be scheduled (7 days before start)
  SCHEDULED = 'scheduled',    // Successfully assigned to orientation session
  FAILED = 'failed',          // Scheduling attempt failed
  FULL = 'full'               // Session was at capacity
}

/**
 * Outlook Orientation Scheduling record interface
 */
export interface OutlookOrientationScheduling {
  id: string;
  hire_id: string;
  hire_name: string;
  hire_email: string;
  start_date: string;                    // YYYY-MM-DD format
  orientation_date: string;              // Calculated: start_date - advance_days
  schedule_trigger_date: string;         // Date to trigger scheduling (same as orientation_date)
  status: OrientationSchedulingStatus;
  orientation_session_id: string | null; // Outlook calendar event ID
  outlook_event_id: string | null;       // Same as orientation_session_id
  teams_meeting_link?: string;           // Microsoft Teams meeting URL
  capacity_at_scheduling?: {
    current: number;
    max: number;
    available: number;
  };
  created_at: string;                    // ISO 8601 timestamp
  scheduled_at?: string;                 // ISO 8601 timestamp when scheduled
  updated_at: string;                    // ISO 8601 timestamp
  error_message?: string;                // Error details if status is failed
  retry_count?: number;                  // Number of scheduling attempts
  last_retry_at?: string;                // Timestamp of last retry
}

/**
 * Outlook Orientation Scheduling Model
 * 
 * Provides CRUD operations for orientation scheduling records
 */
export class OutlookOrientationSchedulingModel {
  private static readonly STORAGE_KEY = 'outlook-orientation-scheduling';

  /**
   * Create a new orientation scheduling record
   * 
   * @param data Partial scheduling data (id, timestamps auto-generated)
   * @returns Created record
   */
  public static create(
    data: Omit<OutlookOrientationScheduling, 'id' | 'created_at' | 'updated_at'>
  ): OutlookOrientationScheduling {
    const record: OutlookOrientationScheduling = {
      id: `outlook-orientation-${data.hire_id}-${Date.now()}`,
      ...data,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      retry_count: 0
    };

    const records = this.findAll();
    records.push(record);
    FileStorage.writeFile(this.STORAGE_KEY, records);

    console.log(`📝 Created Outlook orientation scheduling record: ${record.id}`);
    return record;
  }

  /**
   * Find a scheduling record by ID
   * 
   * @param id Record ID
   * @returns Record or null if not found
   */
  public static findById(id: string): OutlookOrientationScheduling | null {
    const records = this.findAll();
    return records.find(r => r.id === id) || null;
  }

  /**
   * Find all scheduling records for a specific hire
   * 
   * @param hireId Hire ID
   * @returns Array of scheduling records
   */
  public static findByHireId(hireId: string): OutlookOrientationScheduling[] {
    const records = this.findAll();
    return records.filter(r => r.hire_id === hireId);
  }

  /**
   * Find records by status
   * 
   * @param status Status to filter by
   * @returns Array of matching records
   */
  public static findByStatus(status: OrientationSchedulingStatus): OutlookOrientationScheduling[] {
    const records = this.findAll();
    return records.filter(r => r.status === status);
  }

  /**
   * Find records that need to be scheduled today
   * 
   * Used by the job scheduler to process pending orientations.
   * Finds records where schedule_trigger_date is today or past and status is pending.
   * 
   * @returns Array of records to schedule
   */
  public static findPendingForToday(): OutlookOrientationScheduling[] {
    const records = this.findAll();
    const today = new Date().toISOString().split('T')[0];

    return records.filter(r => 
      r.status === OrientationSchedulingStatus.PENDING &&
      r.schedule_trigger_date <= today
    );
  }

  /**
   * Find failed records that can be retried
   * 
   * @param maxRetries Maximum retry count to include
   * @returns Array of failed records
   */
  public static findFailedForRetry(maxRetries: number = 3): OutlookOrientationScheduling[] {
    const records = this.findAll();
    return records.filter(r => 
      r.status === OrientationSchedulingStatus.FAILED &&
      (r.retry_count || 0) < maxRetries
    );
  }

  /**
   * Update a scheduling record
   * 
   * @param id Record ID
   * @param updates Partial record data to update
   * @returns Updated record or null if not found
   */
  public static update(
    id: string,
    updates: Partial<OutlookOrientationScheduling>
  ): OutlookOrientationScheduling | null {
    const records = this.findAll();
    const index = records.findIndex(r => r.id === id);

    if (index === -1) {
      console.warn(`⚠️ Outlook orientation scheduling record not found: ${id}`);
      return null;
    }

    records[index] = {
      ...records[index],
      ...updates,
      updated_at: new Date().toISOString()
    };

    FileStorage.writeFile(this.STORAGE_KEY, records);
    console.log(`✏️ Updated Outlook orientation scheduling record: ${id}`);

    return records[index];
  }

  /**
   * Update scheduling status
   * 
   * @param id Record ID
   * @param status New status
   * @param additionalData Additional data to update (e.g., error_message, scheduled_at)
   * @returns Updated record or null if not found
   */
  public static updateStatus(
    id: string,
    status: OrientationSchedulingStatus,
    additionalData?: Partial<OutlookOrientationScheduling>
  ): OutlookOrientationScheduling | null {
    const updates: Partial<OutlookOrientationScheduling> = {
      status,
      ...additionalData
    };

    // Add scheduled_at timestamp when status changes to scheduled
    if (status === OrientationSchedulingStatus.SCHEDULED && !updates.scheduled_at) {
      updates.scheduled_at = new Date().toISOString();
    }

    return this.update(id, updates);
  }

  /**
   * Increment retry count for a failed record
   * 
   * @param id Record ID
   * @returns Updated record or null if not found
   */
  public static incrementRetryCount(id: string): OutlookOrientationScheduling | null {
    const record = this.findById(id);
    if (!record) return null;

    return this.update(id, {
      retry_count: (record.retry_count || 0) + 1,
      last_retry_at: new Date().toISOString()
    });
  }

  /**
   * Get all scheduling records
   * 
   * @returns Array of all records
   */
  public static findAll(): OutlookOrientationScheduling[] {
    return FileStorage.readFile(this.STORAGE_KEY) || [];
  }

  /**
   * Delete a scheduling record
   * 
   * @param id Record ID
   * @returns true if deleted, false if not found
   */
  public static delete(id: string): boolean {
    const records = this.findAll();
    const index = records.findIndex(r => r.id === id);

    if (index === -1) {
      return false;
    }

    records.splice(index, 1);
    FileStorage.writeFile(this.STORAGE_KEY, records);
    console.log(`🗑️ Deleted Outlook orientation scheduling record: ${id}`);

    return true;
  }

  /**
   * Get scheduling statistics
   * 
   * @returns Statistics object
   */
  public static getStatistics() {
    const records = this.findAll();
    
    return {
      total: records.length,
      pending: records.filter(r => r.status === OrientationSchedulingStatus.PENDING).length,
      scheduled: records.filter(r => r.status === OrientationSchedulingStatus.SCHEDULED).length,
      failed: records.filter(r => r.status === OrientationSchedulingStatus.FAILED).length,
      full: records.filter(r => r.status === OrientationSchedulingStatus.FULL).length,
      successRate: records.length > 0 
        ? ((records.filter(r => r.status === OrientationSchedulingStatus.SCHEDULED).length / records.length) * 100).toFixed(2) + '%'
        : '0%'
    };
  }

  /**
   * Get upcoming orientations (scheduled for future dates)
   * 
   * @param daysAhead Number of days to look ahead (default: 30)
   * @returns Array of upcoming orientation records
   */
  public static getUpcoming(daysAhead: number = 30): OutlookOrientationScheduling[] {
    const records = this.findAll();
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + daysAhead);

    return records.filter(r => {
      if (r.status !== OrientationSchedulingStatus.SCHEDULED) return false;
      
      const orientationDate = new Date(r.orientation_date);
      return orientationDate >= today && orientationDate <= futureDate;
    }).sort((a, b) => 
      new Date(a.orientation_date).getTime() - new Date(b.orientation_date).getTime()
    );
  }

  /**
   * Clean up old records (older than specified days)
   * 
   * @param daysToKeep Number of days to keep records (default: 90)
   * @returns Number of records deleted
   */
  public static cleanup(daysToKeep: number = 90): number {
    const records = this.findAll();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const toKeep = records.filter(r => 
      new Date(r.created_at) >= cutoffDate
    );

    const deletedCount = records.length - toKeep.length;

    if (deletedCount > 0) {
      FileStorage.writeFile(this.STORAGE_KEY, toKeep);
      console.log(`🧹 Cleaned up ${deletedCount} old Outlook orientation scheduling records`);
    }

    return deletedCount;
  }
}

export default OutlookOrientationSchedulingModel;
