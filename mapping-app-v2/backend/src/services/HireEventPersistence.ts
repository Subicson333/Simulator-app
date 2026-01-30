import * as fs from 'fs';
import * as path from 'path';

const HIRE_EVENTS_FILE = path.join(__dirname, '../../../data/hire-events.json');

export interface HireEvent {
  timestamp: string;
  eventType: string;
  payload: any;
  status: 'pending' | 'processed' | 'failed';
  jiraIssueKey?: string;
  error?: string;
}

export class HireEventPersistence {
  /**
   * Ensure the data directory and file exist
   */
  private static ensureFileExists(): void {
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
  static readEvents(): HireEvent[] {
    this.ensureFileExists();
    
    try {
      const data = fs.readFileSync(HIRE_EVENTS_FILE, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error reading hire events file:', error);
      return [];
    }
  }

  /**
   * Write events to the JSON file
   */
  private static writeEvents(events: HireEvent[]): void {
    this.ensureFileExists();
    
    try {
      fs.writeFileSync(HIRE_EVENTS_FILE, JSON.stringify(events, null, 2), 'utf-8');
    } catch (error) {
      console.error('Error writing hire events file:', error);
      throw new Error('Failed to persist hire event');
    }
  }

  /**
   * Append a new hire event to the file
   */
  static appendEvent(eventData: any): HireEvent {
    const events = this.readEvents();
    
    const newEvent: HireEvent = {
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
  static updateEventStatus(
    timestamp: string,
    status: 'processed' | 'failed',
    jiraIssueKey?: string,
    error?: string
  ): void {
    const events = this.readEvents();
    
    const eventIndex = events.findIndex((e) => e.timestamp === timestamp);
    
    if (eventIndex !== -1) {
      events[eventIndex].status = status;
      if (jiraIssueKey) events[eventIndex].jiraIssueKey = jiraIssueKey;
      if (error) events[eventIndex].error = error;
      
      this.writeEvents(events);
      console.log(`📝 Event status updated: ${timestamp} -> ${status}`);
    }
  }

  /**
   * Get all pending events for retry
   */
  static getPendingEvents(): HireEvent[] {
    return this.readEvents().filter((e) => e.status === 'pending' || e.status === 'failed');
  }
}
