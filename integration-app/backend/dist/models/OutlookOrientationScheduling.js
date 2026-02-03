"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutlookOrientationSchedulingModel = exports.OrientationSchedulingStatus = void 0;
const fileStorage_1 = require("../utils/fileStorage");
/**
 * Orientation scheduling status enum
 */
var OrientationSchedulingStatus;
(function (OrientationSchedulingStatus) {
    OrientationSchedulingStatus["PENDING"] = "pending";
    OrientationSchedulingStatus["SCHEDULED"] = "scheduled";
    OrientationSchedulingStatus["FAILED"] = "failed";
    OrientationSchedulingStatus["FULL"] = "full"; // Session was at capacity
})(OrientationSchedulingStatus || (exports.OrientationSchedulingStatus = OrientationSchedulingStatus = {}));
/**
 * Outlook Orientation Scheduling Model
 *
 * Provides CRUD operations for orientation scheduling records
 */
class OutlookOrientationSchedulingModel {
    /**
     * Create a new orientation scheduling record
     *
     * @param data Partial scheduling data (id, timestamps auto-generated)
     * @returns Created record
     */
    static create(data) {
        const record = {
            id: `outlook-orientation-${data.hire_id}-${Date.now()}`,
            ...data,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            retry_count: 0
        };
        const records = this.findAll();
        records.push(record);
        fileStorage_1.FileStorage.writeFile(this.STORAGE_KEY, records);
        console.log(`📝 Created Outlook orientation scheduling record: ${record.id}`);
        return record;
    }
    /**
     * Find a scheduling record by ID
     *
     * @param id Record ID
     * @returns Record or null if not found
     */
    static findById(id) {
        const records = this.findAll();
        return records.find(r => r.id === id) || null;
    }
    /**
     * Find all scheduling records for a specific hire
     *
     * @param hireId Hire ID
     * @returns Array of scheduling records
     */
    static findByHireId(hireId) {
        const records = this.findAll();
        return records.filter(r => r.hire_id === hireId);
    }
    /**
     * Find records by status
     *
     * @param status Status to filter by
     * @returns Array of matching records
     */
    static findByStatus(status) {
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
    static findPendingForToday() {
        const records = this.findAll();
        const today = new Date().toISOString().split('T')[0];
        return records.filter(r => r.status === OrientationSchedulingStatus.PENDING &&
            r.schedule_trigger_date <= today);
    }
    /**
     * Find failed records that can be retried
     *
     * @param maxRetries Maximum retry count to include
     * @returns Array of failed records
     */
    static findFailedForRetry(maxRetries = 3) {
        const records = this.findAll();
        return records.filter(r => r.status === OrientationSchedulingStatus.FAILED &&
            (r.retry_count || 0) < maxRetries);
    }
    /**
     * Update a scheduling record
     *
     * @param id Record ID
     * @param updates Partial record data to update
     * @returns Updated record or null if not found
     */
    static update(id, updates) {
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
        fileStorage_1.FileStorage.writeFile(this.STORAGE_KEY, records);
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
    static updateStatus(id, status, additionalData) {
        const updates = {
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
    static incrementRetryCount(id) {
        const record = this.findById(id);
        if (!record)
            return null;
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
    static findAll() {
        return fileStorage_1.FileStorage.readFile(this.STORAGE_KEY) || [];
    }
    /**
     * Delete a scheduling record
     *
     * @param id Record ID
     * @returns true if deleted, false if not found
     */
    static delete(id) {
        const records = this.findAll();
        const index = records.findIndex(r => r.id === id);
        if (index === -1) {
            return false;
        }
        records.splice(index, 1);
        fileStorage_1.FileStorage.writeFile(this.STORAGE_KEY, records);
        console.log(`🗑️ Deleted Outlook orientation scheduling record: ${id}`);
        return true;
    }
    /**
     * Get scheduling statistics
     *
     * @returns Statistics object
     */
    static getStatistics() {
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
    static getUpcoming(daysAhead = 30) {
        const records = this.findAll();
        const today = new Date();
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + daysAhead);
        return records.filter(r => {
            if (r.status !== OrientationSchedulingStatus.SCHEDULED)
                return false;
            const orientationDate = new Date(r.orientation_date);
            return orientationDate >= today && orientationDate <= futureDate;
        }).sort((a, b) => new Date(a.orientation_date).getTime() - new Date(b.orientation_date).getTime());
    }
    /**
     * Clean up old records (older than specified days)
     *
     * @param daysToKeep Number of days to keep records (default: 90)
     * @returns Number of records deleted
     */
    static cleanup(daysToKeep = 90) {
        const records = this.findAll();
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
        const toKeep = records.filter(r => new Date(r.created_at) >= cutoffDate);
        const deletedCount = records.length - toKeep.length;
        if (deletedCount > 0) {
            fileStorage_1.FileStorage.writeFile(this.STORAGE_KEY, toKeep);
            console.log(`🧹 Cleaned up ${deletedCount} old Outlook orientation scheduling records`);
        }
        return deletedCount;
    }
}
exports.OutlookOrientationSchedulingModel = OutlookOrientationSchedulingModel;
OutlookOrientationSchedulingModel.STORAGE_KEY = 'outlook-orientation-scheduling';
exports.default = OutlookOrientationSchedulingModel;
//# sourceMappingURL=OutlookOrientationScheduling.js.map