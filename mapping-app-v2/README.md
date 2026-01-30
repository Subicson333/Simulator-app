# Mapping App - IT Onboarding Automation

A minimal full-stack mapping application for automating IT Onboarding in JIRA with configurable field mapping and rulebook transformations.

## Tech Stack

- **Backend**: Node.js + TypeScript + Express
- **Frontend**: React + TypeScript + Tailwind CSS
- **Database**: MongoDB
- **API Integration**: JIRA REST API v3

## Features

### 1. Authentication
- Dummy login with environment-based credentials
- Basic auth token generation

### 2. Settings Page
Configure JIRA and notification settings:
- JIRA Base URL, User Email, API Token
- JIRA Project Key and Issue Type
- Teams Webhook URL (optional)
- Notification mode (Teams or Log)

### 3. Mapping Sheet
Define field mappings with rule-based transformations:
- Source Path: Dot notation (e.g., `hire.firstName`)
- Target Field: JIRA field (e.g., `summary`, `customfield_XXXXX`)
- Rules: Chain of transformations with parameters

**Available Operations:**
- `trim` - Remove whitespace
- `toLowerCase` - Convert to lowercase
- `toUpperCase` - Convert to uppercase
- `toTitleCase` - Title case
- `replace` - String replacement (map-based)
- `regexReplace` - Regex replacement
- `dateToISO` - Convert to ISO format
- `formatDate` - Format date (supports YYYY-MM-DD)
- `mapValues` - Map value to another value
- `defaultValue` - Set default if empty
- `nullIfEmpty` - Set to null if empty
- `join` - Join array with separator
- `concat` - Concatenate strings
- `computePriorityByStartDate` - <=5 days = Highest, else Medium

### 4. Run Logs
- View all hire event processing runs
- Filter by success/failed status
- Retry failed runs with stored payload
- Display error messages and JIRA issue keys

### 5. Hire Event Processing
POST `/api/events/hire` accepts hire event data and:
- Applies mapping rules
- Creates JIRA issue via REST API
- Persists run logs with payload hash
- Returns issue key and run ID

## Installation

### Prerequisites
- Node.js 16+
- MongoDB (local or remote)

### Setup

1. **Clone and navigate:**
   ```bash
   cd mapping-app-v1
   ```

2. **Install dependencies:**
   ```bash
   ./install.sh
   ```

3. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your JIRA credentials
   ```

4. **Start MongoDB (if needed):**
   ```bash
   docker run -d -p 27017:27017 --name mongodb mongo
   ```

5. **Run application:**
   ```bash
   ./run.sh
   ```

## Usage

### Login
- **URL**: http://localhost:5173
- **Default Credentials**: admin / password (from .env)

### Configure JIRA
1. Go to Settings
2. Enter JIRA Base URL, User Email, API Token
3. Set Project Key and Issue Type
4. Save

### Create Mappings
1. Go to Mapping Sheet
2. Add rows with source paths and target fields
3. Add rules to each field
4. Save

### Test Hire Events
POST to `http://localhost:5000/api/events/hire`:
```bash
curl -X POST http://localhost:5000/api/events/hire \
  -H "Content-Type: application/json" \
  -d '{
    "hire": {
      "firstName": "John",
      "lastName": "Doe",
      "startDate": "2024-02-01",
      "email": "john@example.com"
    }
  }'
```

### View Run Logs
- Go to Run Logs
- See all processed hire events
- Retry failed runs

## API Endpoints

### Authentication
- `POST /api/login` - Login with username/password

### Protected Routes (require Basic Auth)
- `GET /api/settings` - Get current settings
- `POST /api/settings` - Save settings
- `GET /api/mapping` - Get all mappings
- `POST /api/mapping` - Create mapping
- `POST /api/mapping/bulk` - Save all mappings
- `PUT /api/mapping/:id` - Update mapping
- `DELETE /api/mapping/:id` - Delete mapping
- `GET /api/runlogs` - Get run logs
- `GET /api/runlogs/:runId` - Get specific run
- `POST /api/runlogs/:runId/retry` - Retry failed run

### Public Routes
- `POST /api/events/hire` - Process hire event
- `GET /health` - Health check

## Database Schema

### Mappings Collection
```javascript
{
  id: String,
  sourcePath: String,
  targetField: String,
  rules: [{
    operation: String,
    value: Mixed,
    regex: String,
    flags: String,
    format: String,
    defaultValue: String
  }],
  createdAt: Date,
  updatedAt: Date
}
```

### Settings Collection
```javascript
{
  jiraBaseUrl: String,
  jiraUserEmail: String,
  jiraApiToken: String,
  jiraProjectKey: String,
  jiraIssueTypeOnboarding: String,
  teamsWebhookUrl: String,
  notifyMode: 'teams' | 'log',
  createdAt: Date,
  updatedAt: Date
}
```

### RunLogs Collection
```javascript
{
  runId: String,
  status: 'success' | 'failed',
  onboardingIssueKey: String,
  error: String,
  payloadHash: String,
  payload: Object,
  jiraResponse: Object,
  timestamp: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## Theme

- **Background**: #FFFFFF
- **Text**: #111111
- **Borders**: #E5E7EB
- **Accent Red**: #DC2626

## Development

### Backend
```bash
cd backend
npm run dev      # Start with ts-node
npm run build    # Compile TypeScript
npm start        # Run compiled version
```

### Frontend
```bash
cd frontend
npm run dev      # Start dev server
npm run build    # Build for production
npm run preview  # Preview production build
```

## Troubleshooting

### MongoDB Connection Error
Ensure MongoDB is running:
```bash
# Local MongoDB
mongod

# Or Docker
docker run -d -p 27017:27017 mongo
```

### JIRA Connection Error
- Verify JIRA Base URL format (include https://)
- Check API Token (not password)
- Ensure user email is correct
- Test token in JIRA account settings

### Port Already in Use
- Backend: Change PORT in .env
- Frontend: Vite will prompt for alternate port

## License

MIT
