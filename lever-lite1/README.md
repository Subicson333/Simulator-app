# Lever Lite Mock App

A minimal web application that simulates a hiring event manager, built with Node.js/Express (backend) and React (frontend).

## Project Structure

```
lever-lite-mock-app/
├── backend/
│   ├── src/
│   │   ├── types.ts           # TypeScript interfaces
│   │   ├── mockData.ts        # Mock candidate data
│   │   ├── index.ts           # Express server entry point
│   │   └── routes/
│   │       ├── auth.ts        # Authentication routes
│   │       └── candidates.ts  # Candidate management routes
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example           # Environment variables template
│   └── .gitignore
├── frontend/
│   ├── src/
│   │   ├── types.ts           # TypeScript interfaces
│   │   ├── api.ts             # API client
│   │   ├── index.css          # Global styles
│   │   ├── index.tsx          # React entry point
│   │   ├── App.tsx            # Main App component
│   │   └── pages/
│   │       ├── LoginPage.tsx
│   │       ├── CandidatesListPage.tsx
│   │       └── CandidateDetailPage.tsx
│   ├── public/
│   │   └── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   └── postcss.config.js
├── README.md
└── .env.example (root)
```

## Features

- **Login**: Dummy authentication with username/password from environment variables
- **Candidates List**: View all candidates with quick status overview
- **Candidate Details**: Full candidate profile with all required fields
- **Mark as Hired**: Send hiring event to external API with complete candidate payload
- **Event Delivery Status**: Shows last payload, response, and error details
- **Retry Mechanism**: Retry failed event delivery attempts
- **Error Handling**: Robust handling of network failures and API errors

## Candidate Model Fields

All candidates include the following fields:
- `firstName`, `lastName`
- `workEmail`, `personalEmail`
- `startDate`
- `hiringManagerEmail`
- `location`
- `jobTitle`
- `laptopNeeds`
- `accessProfile` (array of strings)
- `costCenter`
- `hiringTeamContact`
- `citizenshipFlag` (US or FN)
- `itarRequired` (boolean)
- `status` (pending, hired, rejected)

## Technology Stack

### Backend
- Node.js + TypeScript
- Express.js (HTTP server)
- Axios (HTTP client for external API calls)
- CORS enabled for frontend communication

### Frontend
- React 18
- React Router (navigation)
- TypeScript
- Tailwind CSS (styling)
- Axios (API communication)

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file from template
cp .env.example .env

# Edit .env and set your values (or use defaults):
# LOGIN_USERNAME=admin
# LOGIN_PASSWORD=password123
# PORT=5000
# MAPPING_APP_URL=http://localhost:8080

# Start development server
npm run dev

# Or build and run production build
npm run build
npm start
```

The backend will start on `http://localhost:5000`

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

The frontend will start on `http://localhost:3000`

## Usage

### Login
1. Navigate to `http://localhost:3000`
2. Use credentials:
   - Username: `admin`
   - Password: `password123`

### View Candidates
- After login, you'll see a grid of all available candidates
- Click "View Details" on any candidate card

### Mark as Hired
1. On the candidate detail page, click "Mark as Hired" button
2. The app will:
   - Update the candidate status to "hired"
   - Send a POST request to `${MAPPING_APP_URL}/api/events/hire`
   - Display the event delivery status with payload and response

### Monitor Event Delivery
- The "Event Delivery Status" section shows:
  - Last attempt timestamp
  - Success/Failure status
  - Last payload sent (JSON)
  - Last response received
  - Retry button if failed

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login with username/password

### Candidates
- `GET /api/candidates` - Get all candidates
- `GET /api/candidates/:id` - Get single candidate
- `POST /api/candidates/:id/hire` - Mark candidate as hired and send event
- `GET /api/candidates/:id/event-status` - Get event delivery status
- `POST /api/candidates/event/retry` - Retry last failed event

## Hire Event Payload

When marking a candidate as hired, the following payload is sent to the mapping app:

```json
{
  "eventType": "LEVER_HIRED",
  "candidate": {
    "id": "cand-001",
    "firstName": "John",
    "lastName": "Smith",
    "workEmail": "john.smith@company.com",
    "personalEmail": "john.smith@gmail.com",
    "startDate": "2024-02-15",
    "hiringManagerEmail": "manager@company.com",
    "location": "San Francisco, CA",
    "jobTitle": "Senior Software Engineer",
    "laptopNeeds": "MacBook Pro 16-inch",
    "accessProfile": ["engineering", "github", "slack"],
    "costCenter": "ENG-001",
    "hiringTeamContact": "hr@company.com",
    "citizenshipFlag": "US",
    "itarRequired": false,
    "status": "hired"
  }
}
```

## Error Handling

The application handles the following error scenarios:

- **Network Failures**: Displays error message with retry option
- **4xx Errors**: Shows specific API error messages
- **5xx Errors**: Shows server error with retry capability
- **Timeout**: 5-second timeout on event delivery requests
- **Missing Configuration**: Alerts if MAPPING_APP_URL not configured

## Environment Variables

### Backend (.env)
```
LOGIN_USERNAME=admin
LOGIN_PASSWORD=password123
PORT=5000
NODE_ENV=development
MAPPING_APP_URL=http://localhost:8080
```

### Frontend (implicit)
Frontend uses `REACT_APP_API_URL` environment variable (defaults to `http://localhost:5000`)

## Scripts

### Backend
```bash
npm run dev      # Start TypeScript development server
npm run build    # Compile TypeScript to JavaScript
npm start        # Run compiled JavaScript
```

### Frontend
```bash
npm start        # Start React development server
npm run build    # Build optimized production bundle
npm test         # Run tests
```

## Mock Data

The app comes with 4 pre-populated candidates:
1. John Smith - Senior Software Engineer
2. Sarah Johnson - Product Manager
3. Alex Chen - DevOps Engineer
4. Emily Rodriguez - UX Designer

All candidates start with "pending" status and can be marked as "hired" or "rejected".

## Notes

- All authentication is handled locally (no external auth service)
- Event delivery status is stored in-memory (resets on server restart)
- No database required - this is a mock/demo application
- Supports TypeScript for type safety on both frontend and backend
- Tailwind CSS for responsive, modern UI

## License

ISC
