# 7-Day Email Scheduling - Quick Reference

## ✅ Implementation Complete

The orientation email scheduler now follows the correct 7-day logic:

### 🎯 Rules

| Scenario | Behavior | Example |
|----------|----------|---------|
| **Start date > 7 days away** | Schedule for (start - 7 days) | Today: Apr 1, Start: Apr 20 → Email: Apr 13 |
| **Start date ≤ 7 days away** | Send immediately | Today: Apr 1, Start: Apr 5 → Email: Apr 1 |

### 📊 Test Results

All 6 test scenarios **PASSED** ✅

```
Test 1: 20 days away → Email Apr 14 ✅ PASS
Test 2: 7 days away  → Email Apr 1  ✅ PASS
Test 3: 5 days away  → Email Apr 1  ✅ PASS
Test 4: 1 day away   → Email Apr 1  ✅ PASS
Test 5: 14 days away → Email Apr 8  ✅ PASS
Test 6: 30 days away → Email Apr 24 ✅ PASS
```

## 🚀 How It Works

### When Candidate is Marked as Hired

1. **Backend receives hire event** with start date
2. **SchedulerService calculates:**
   - Days until start date
   - If > 7 days: status = `"pending"` (scheduled)
   - If ≤ 7 days: status = `"ready"` (immediate)
3. **Email behavior:**
   - `ready`: Sends immediately
   - `pending`: Background scheduler sends on due date

### Background Scheduler

- **Runs:** Every 60 seconds
- **Checks:** All pending schedules
- **Sends:** Emails when (start date - 7 days) arrives
- **Logs:** All emails to email-history.json

## 📁 Files Modified

### Core Logic
- ✅ `backend/src/services/SchedulerService.ts` - 7-day calculation
- ✅ `backend/src/services/OrientationEmailScheduler.ts` - Background job
- ✅ `backend/src/routes/events.ts` - Smart triggering
- ✅ `backend/src/index.ts` - Scheduler initialization

### Testing & Docs
- ✅ `backend/src/tests/scheduling-logic.test.ts` - Test suite
- ✅ `ORIENTATION_SCHEDULER_7DAY_LOGIC.md` - Full documentation

## 🧪 Testing

### Run Test Suite
```bash
cd mapping-app-v2/backend
npx ts-node -e "const test = require('./src/tests/scheduling-logic.test.ts').default; test.runTestScenarios();"
```

### Manual Test Scenarios

**Scenario A: Start Date Far Away**
```json
{
  "startDate": "2026-02-20",
  "today": "2026-01-30"
}
Expected: Status "pending", email sends Feb 13
```

**Scenario B: Start Date Soon**
```json
{
  "startDate": "2026-02-03",
  "today": "2026-01-30"
}
Expected: Status "ready", email sends Jan 30 (immediately)
```

## 🔍 Verification

### Check Schedule Status
```bash
cat mapping-app-v2/backend/data/orientation-schedules.json
```

Look for:
- `status`: `"pending"` or `"ready"`
- `startDate`: Candidate's start date
- `orientationDate`: Same as start date

### Check Email History
```bash
cat mapping-app-v2/backend/data/email-history.json
```

Look for:
- `purpose`: `"orientation_invite"`
- `status`: `"sent"`
- `sentAt`: Timestamp when email was sent

## 🌍 Timezone Support

All calculations are timezone-aware:
- Dates parsed as UTC to avoid offset issues
- Email times converted to candidate's local timezone
- Proper handling across different regions

## ✅ Success Criteria Met

- [x] No premature emails (>7 days)
- [x] Immediate send (≤7 days)
- [x] Correct 7-day calculation
- [x] Background scheduler running
- [x] Timezone-aware
- [x] All tests passing
- [x] Logged to email history

## 📝 Example Logs

When candidate is hired:

```
📅 Scheduling orientation for John Smith
   Start Date: 2026-04-20
   Today: 2026-04-01
   Days Until Start: 19

   ⏳ Email scheduled for: 2026-04-13 (7 days before start)
✅ Orientation scheduled successfully
   Orientation Date: 2026-04-20 at 10:00 Asia/Kolkata
   Status: pending

⏳ Start date > 7 days away - email will be sent automatically 7 days before start date
   Background scheduler will process this on the due date
```

## 🔄 Scheduler Status

Check scheduler status:
```bash
curl http://localhost:4000/api/scheduler/stats
```

Response:
```json
{
  "running": true,
  "checkIntervalSeconds": 60,
  "pendingCount": 5,
  "readyCount": 2
}
```

## 📧 Email Preview

### Candidate Email
- **Subject:** "Orientation Program Schedule – Welcome to the Team!"
- **Content:** Full schedule, calendar invite, contact info
- **Attachment:** .ics calendar file

### Hiring Manager Email
- **Subject:** "Orientation Scheduled for [Name]"
- **Content:** Candidate details, start date, orientation date

## 🆘 Troubleshooting

### Email not sending immediately (≤7 days)
1. Check status in orientation-schedules.json (should be "ready")
2. Verify triggerOrientationNow() was called
3. Check email-history.json for delivery status

### Email not sending on scheduled date (>7 days)
1. Verify background scheduler is running (check server logs)
2. Check orientation-schedules.json (status should be "pending")
3. Wait for due date arrival

### Wrong send date calculated
1. Verify start date format (YYYY-MM-DD)
2. Check timezone handling in logs
3. Run test suite to verify logic

---

**Status:** ✅ Implementation Complete
**Last Updated:** January 30, 2026
**Version:** 2.0 - 7-Day Logic
