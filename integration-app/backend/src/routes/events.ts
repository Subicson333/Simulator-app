import { Router, Request, Response } from 'express';
import axios from 'axios';
import { MappingService } from '../services/MappingService';
import { JiraService } from '../services/JiraService';
import { RunLogsService } from '../services/RunLogsService';
import { HireEventPersistence } from '../services/HireEventPersistence';
import SchedulerService from '../services/SchedulerService';
import EmailService from '../services/EmailService';
import OutlookOrientationScheduler, { NewHireData } from '../services/OutlookOrientationScheduler';
import OutlookOrientationSchedulingModel, { OrientationSchedulingStatus } from '../models/OutlookOrientationScheduling';
import { isMsGraphConfigured } from '../config/msGraph.config';

const router = Router();

// POST /api/events/hire
router.post('/hire', async (req: Request, res: Response) => {
  let persistedEvent: any = null;
  
  try {
    console.log('📨 Received hire event:', JSON.stringify(req.body, null, 2));
    
    // Step 1: Persist the hire event FIRST (fail fast if this doesn't work)
    try {
      persistedEvent = HireEventPersistence.appendEvent(req.body);
      console.log('✅ Event persisted to JSON file');
    } catch (persistError: any) {
      console.error('❌ Failed to persist event:', persistError.message);
      return res.status(500).json({
        status: 'failed',
        error: 'Failed to persist hire event',
        details: persistError.message,
      });
    }
    
    // Handle both direct candidate data and wrapped LEVER_HIRED event format
    let sourceData = req.body;
    
    if (req.body.eventType === 'LEVER_HIRED' && req.body.payload) {
      console.log('🔍 Extracting payload from LEVER_HIRED event');
      sourceData = req.body.payload;
    }

    console.log('📋 Source data for mapping:', JSON.stringify(sourceData, null, 2));

    // Step 2: Get settings from environment variables
    const settings: any = {
      jiraBaseUrl: process.env.JIRA_BASE_URL,
      jiraUserEmail: process.env.JIRA_USER_EMAIL,
      jiraApiToken: process.env.JIRA_API_TOKEN,
      jiraProjectKey: process.env.JIRA_PROJECT_KEY,
      jiraIssueTypeOnboarding: process.env.JIRA_ISSUE_TYPE_ONBOARDING || 'New Hire Onboarding Request',
    };
    
    if (!settings.jiraProjectKey) {
      const errorMsg = 'JIRA settings not configured - set JIRA_PROJECT_KEY in .env';
      console.error('❌', errorMsg);
      
      // Update persisted event status
      if (persistedEvent) {
        HireEventPersistence.updateEventStatus(
          persistedEvent.timestamp,
          'failed',
          undefined,
          errorMsg
        );
      }
      
      return res.status(400).json({ 
        status: 'failed',
        error: errorMsg,
        eventTimestamp: persistedEvent?.timestamp,
      });
    }

    console.log('⚙️ Using settings from environment variables');

    // Step 3: Apply mappings and get JIRA issue fields
    console.log('🗂️ Applying mappings...');
    let issueFields: any = {};
    try {
      const mappingPromise = MappingService.applyMappings(sourceData);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Mapping timeout')), 2000)
      );
      issueFields = await Promise.race([mappingPromise, timeoutPromise]);
      console.log('✅ Mapped fields:', JSON.stringify(issueFields, null, 2));
    } catch (mappingError: any) {
      console.warn('⚠️ Mapping failed, using empty fields:', mappingError.message);
    }

    // Build JIRA issue payload with properly formatted fields
    const firstName = issueFields.customfield_10054 || sourceData.candidate?.firstName || '';
    const lastName = issueFields.customfield_10055 || sourceData.candidate?.lastName || '';
    const defaultSummary = `New Hire Onboarding – ${firstName} ${lastName}`.trim();

    // Clean and format the fields for JIRA
    const fields: any = {
      project: {
        key: settings.jiraProjectKey,
      },
      issuetype: {
        name: settings.jiraIssueTypeOnboarding,
      },
      summary: defaultSummary,
    };

    // Add string fields (trim and validate)
    // NOTE: Exclude read-only fields: customfield_10079 (Work Email), customfield_10080 (Cost Center), customfield_10081 (Hiring Team Contact)
    const stringFields = [
      'customfield_10054', // firstName
      'customfield_10055', // lastName
      //'customfield_10079', // workEmail - READ ONLY
      'customfield_10065', // personalEmail
      'customfield_10077', // jobTitle
      'customfield_10075', // location
       'customfield_10080', // costCenter - READ ONLY
      'customfield_10081', // hiringTeamContact - READ ONLY
    ];

    stringFields.forEach(field => {
      if (issueFields[field]) {
        fields[field] = String(issueFields[field]).trim();
      }
    });

    // Handle datetime fields (startDate)
    if (issueFields.customfield_10051) {
      fields.customfield_10051 = issueFields.customfield_10051; // ISO format datetime
    }

    // Handle array fields (options) - Laptop Needs, Access Profile, Citizenship
    const arrayFields = [
      'customfield_10083', // Laptop Needs - multiselect
      'customfield_10084', // Access Profile - multiselect
      'customfield_10085', // Citizenship Flag - multiselect
    ];

    arrayFields.forEach(field => {
      if (issueFields[field]) {
        if (Array.isArray(issueFields[field])) {
          fields[field] = issueFields[field].map((v: any) => 
            typeof v === 'string' ? { value: v } : v
          );
        } else if (typeof issueFields[field] === 'string') {
          fields[field] = [{ value: issueFields[field] }];
        }
      }
    });

    // Handle boolean field (ITAR Required) - convert to 0 or 1
    if (issueFields.customfield_10088 !== undefined) {
      fields.customfield_10088 = issueFields.customfield_10088 ? 1 : 0;
    }

    // 🆕 Handle Hiring Manager as User Picker field (customfield_10082)
    // Jira Cloud requires accountId for User Picker fields, not email/name
    const hiringManagerFromMappings = issueFields.customfield_10082;
    const hiringManagerFromCandidate = sourceData.candidate?.hiringManager || 
                                       sourceData.candidate?.hiringManagerAccountId;
    const hiringManagerEmailFromCandidate = sourceData.candidate?.hiringManagerEmail || 
                                            sourceData.hiringManagerEmail;
    
    let hiringManagerToProcess = hiringManagerFromMappings || hiringManagerFromCandidate || hiringManagerEmailFromCandidate;
    
    if (hiringManagerToProcess) {
      const isEmail = String(hiringManagerToProcess).includes('@');
      
      if (isEmail) {
        try {
          const accountId = await JiraService.getAccountIdByEmail(hiringManagerToProcess);
          if (accountId) {
            fields.customfield_10082 = { accountId: accountId };
          }
        } catch (userSearchError: any) {
          console.error(`❌ Hiring Manager lookup error: ${userSearchError.message}`);
        }
      } else {
        fields.customfield_10082 = { accountId: hiringManagerToProcess };
      }
    }

    const jiraPayload = {
      fields: fields,
    };

    console.log('📦 JIRA Payload:', JSON.stringify(jiraPayload, null, 2));

    let onboardingIssueKey: string | undefined;
    let error: string | undefined;
    let runLog: any;

    // Step 4: Create JIRA issue (only after persistence succeeded)
    try {
      console.log('🔄 Creating JIRA issue...');
      
      // Only call Jira if we have credentials
      let jiraResult: any = null;
      if (settings.jiraBaseUrl && settings.jiraApiToken) {
        try {
          const jiraPromise = JiraService.createIssue(jiraPayload);
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('JIRA issue creation timeout')), 5000)
          );
          jiraResult = await Promise.race([jiraPromise, timeoutPromise]);
          console.log('✅ JIRA issue created:', jiraResult.key);
          onboardingIssueKey = jiraResult.key;
        } catch (jiraError: any) {
          console.error('❌ JIRA Error Details:', jiraError.response?.data || jiraError.message);
          console.warn('⚠️ JIRA issue creation failed:', jiraError.message);
          error = jiraError.response?.data?.errors ? JSON.stringify(jiraError.response.data.errors) : jiraError.message;
          // Use a mock key for testing
          onboardingIssueKey = `MOCK-${Date.now()}`;
          jiraResult = { key: onboardingIssueKey };
        }
      } else {
        console.log('ℹ️ No Jira credentials, using mock key');
        onboardingIssueKey = `MOCK-${Date.now()}`;
        jiraResult = { key: onboardingIssueKey };
      }

      // 🆕 Send sync update back to Lever Lite
      const candidateId = sourceData.candidate?.id || sourceData.id;
      if (candidateId && !error) {
        try {
          const leverLiteUrl = process.env.LEVER_LITE_URL || 'http://localhost:5000';
          await axios.post(
            `${leverLiteUrl}/api/candidates/${candidateId}/sync-update`,
            {
              syncType: 'jira',
              synced: true,
              jiraKey: onboardingIssueKey,
              syncedAt: new Date().toISOString(),
            },
            { timeout: 5000 }
          );
          console.log(`✅ Sync update sent to Lever Lite for candidate ${candidateId}`);
        } catch (callbackError: any) {
          console.warn(`⚠️ Failed to notify Lever Lite of Jira sync:`, callbackError.message);
          // Don't fail the whole request if callback fails
        }
      }

      // 🆕 SCHEDULE ORIENTATION EMAIL WITH 7-DAY LOGIC
      // Extract candidate info and schedule orientation if start date exists
      if (sourceData.candidate && sourceData.candidate.confirmedStartDate && !error) {
        try {
          const candidate = sourceData.candidate;
          const candidateName = `${candidate.firstName} ${candidate.lastName}`;
          const candidateEmail = candidate.workEmail || candidate.personalEmail;
          const candidateLocation = candidate.location || 'Unknown';
          const startDate = candidate.confirmedStartDate;

          console.log(`\n📅 Scheduling orientation for ${candidateName}`);
          console.log(`   Start Date: ${startDate}`);
          console.log(`   Location: ${candidateLocation}`);

          // Schedule the orientation with 7-day smart logic (now async)
          const schedule = await SchedulerService.scheduleOrientation(
            candidateId || candidate.id,
            candidateName,
            candidateEmail,
            candidateLocation,
            startDate
          );

          console.log(`✅ Orientation scheduled: ${schedule.orientationDate} at ${schedule.orientationTime} (${schedule.timezone})`);

          // 🎯 Smart Trigger: Only send immediately if status is "ready"
          if (schedule.status === "ready") {
            const triggerDays = SchedulerService.getConfig().offsetDays ?? 7;
            console.log(`\n📧 Start date within ${triggerDays} days - sending orientation email immediately...`);
            const sent = await SchedulerService.triggerOrientationNow(candidateId || candidate.id);

            if (sent) {
              console.log(`✅ Orientation email sent to ${candidateEmail}`);
            } else {
              console.warn(`⚠️ Failed to send orientation email immediately`);
            }
          } else {
            const triggerDays = SchedulerService.getConfig().offsetDays ?? 7;
            console.log(`\n⏳ Start date > ${triggerDays} days away - email will be sent automatically ${triggerDays} days before start date`);
            console.log(`   Background scheduler will process this on the due date`);
          }
        } catch (schedulerError: any) {
          console.warn(`⚠️ Orientation scheduling failed:`, schedulerError.message);
          // Don't fail the whole request if scheduling fails
        }

        // 🆕 OUTLOOK ORIENTATION SCHEDULING (NEW FEATURE)
        // Schedule new hire to Outlook calendar orientation sessions
        // This runs in addition to the existing email orientation scheduling
        if (isMsGraphConfigured()) {
          try {
            console.log(`\n🎯 Outlook Orientation Scheduling (Timezone-Aware)...`);
            
            const candidate = sourceData.candidate;
            
            // Extract location from various possible fields in Lever payload
            // Lever may provide location in different formats:
            // - location: "San Francisco, CA" (direct string)
            // - location: { name: "San Francisco Office" }
            // - customFields.location
            let candidateLocation = candidate.location;
            
            if (typeof candidateLocation === 'object' && candidateLocation !== null) {
              // Handle location as object { name: "..." }
              candidateLocation = candidateLocation.name || candidateLocation.displayName || '';
            }
            
            if (!candidateLocation) {
              // Try custom fields
              candidateLocation = candidate.customFields?.location || 
                                candidate.locationName || 
                                issueFields.customfield_10075; // JIRA location field
            }
            
            console.log(`   📍 Extracted Location: ${candidateLocation || 'Not provided'}`);
            
            const newHire: NewHireData = {
              id: candidateId || candidate.id,
              firstName: candidate.firstName,
              lastName: candidate.lastName,
              email: candidate.workEmail || candidate.personalEmail,
              startDate: candidate.confirmedStartDate,
              location: candidateLocation,
              timezone: candidate.timezone, // May be provided directly by Lever
              hiringManager: candidate.hiringManager ? {
                name: candidate.hiringManager,
                email: candidate.hiringManagerEmail
              } : undefined
            };

            console.log(`   🌍 Candidate Timezone: ${newHire.timezone || 'Will be resolved from location'}`);

            // Create pending scheduling record
            OutlookOrientationSchedulingModel.create({
              hire_id: newHire.id,
              hire_name: `${newHire.firstName} ${newHire.lastName}`,
              hire_email: newHire.email,
              start_date: newHire.startDate,
              orientation_date: '', // Will be calculated by scheduler
              schedule_trigger_date: '', // Will be calculated by scheduler
              status: OrientationSchedulingStatus.PENDING,
              orientation_session_id: null,
              outlook_event_id: null
            });

            console.log(`✅ Outlook orientation scheduling record created (pending)`);
            console.log(`   Will be processed by daily job 7 days before start date`);
            console.log(`   Scheduling will use candidate's local business hours (9 AM - 5 PM ${newHire.timezone || 'TBD'})`);
          } catch (outlookSchedulerError: any) {
            console.warn(`⚠️ Outlook orientation scheduling failed (non-blocking):`, outlookSchedulerError.message);
            // Don't fail the whole request if Outlook scheduling fails
          }
        } else {
          console.log(`ℹ️ Outlook orientation scheduling not configured (skipping)`);
        }
      }

      // Update persisted event with Jira key
      if (persistedEvent) {
        HireEventPersistence.updateEventStatus(
          persistedEvent.timestamp,
          error ? 'failed' : 'processed',
          onboardingIssueKey,
          error
        );
      }

      // Save run log (optional, don't fail if this doesn't work)
      console.log('💾 Saving run log...');
      try {
        const runLogPromise = RunLogsService.createRunLog(
          jiraPayload,
          error ? 'failed' : 'success',
          onboardingIssueKey,
          error,
          jiraResult
        );
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('RunLog creation timeout')), 2000)
        );
        runLog = await Promise.race([runLogPromise, timeoutPromise]);
        console.log('✅ Run log saved');
      } catch (logError: any) {
        console.warn('⚠️ Run log save failed:', logError.message);
        runLog = { runId: `RUN-${Date.now()}` };
      }

      // Return success response
      console.log('📤 Sending success response');
      res.json({
        onboardingIssueKey,
        runId: runLog.runId,
        status: error ? 'partial' : 'success',
        eventTimestamp: persistedEvent?.timestamp,
        message: error ? 'Event persisted but Jira creation failed' : 'Event persisted and Jira ticket created',
        error: error,
      });
    } catch (jiraError: any) {
      error = jiraError.message || 'Unknown JIRA error';
      console.error('❌ Error:', error);

      // Update persisted event
      if (persistedEvent) {
        HireEventPersistence.updateEventStatus(
          persistedEvent.timestamp,
          'failed',
          undefined,
          error
        );
      }

      // Save failed run log
      try {
        const runLogPromise = RunLogsService.createRunLog(
          jiraPayload,
          'failed',
          undefined,
          error
        );
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('RunLog timeout')), 2000)
        );
        runLog = await Promise.race([runLogPromise, timeoutPromise]);
      } catch (logError: any) {
        console.warn('⚠️ Failed run log save failed:', logError.message);
        runLog = { runId: `RUN-${Date.now()}` };
      }

      // Return error response but with runId for potential retry
      res.status(400).json({
        runId: runLog.runId,
        status: 'failed',
        eventTimestamp: persistedEvent?.timestamp,
        error: error,
        message: 'Event persisted but Jira creation failed',
      });
    }
  } catch (error: any) {
    console.error('💥 Uncaught error:', error);
    
    // Update persisted event if we have one
    if (persistedEvent) {
      try {
        HireEventPersistence.updateEventStatus(
          persistedEvent.timestamp,
          'failed',
          undefined,
          error.message
        );
      } catch (updateError) {
        console.error('Failed to update event status:', updateError);
      }
    }
    
    res.status(500).json({
      status: 'failed',
      error: error.message || 'Internal server error',
      eventTimestamp: persistedEvent?.timestamp,
    });
  }
});

export default router;
