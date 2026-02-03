import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import settingsRouter from './routes/settings';
import mappingRouter from './routes/mapping';
import runLogsRouter from './routes/runlogs';
import eventsRouter from './routes/events';
import orientationRouter from './routes/orientation';
import schedulerRouter from './routes/scheduler';
import emailRouter from './routes/emails';
import emailTemplatesRouter from './routes/emailTemplates';
import outlookOrientationRouter from './routes/outlookOrientation';
import { FileStorage } from './utils/fileStorage';
import OrientationEmailScheduler from './services/OrientationEmailScheduler';
import SchedulerService from './services/SchedulerService';
import EmailService from './services/EmailService';
import OutlookOrientationScheduleJob from './jobs/OutlookOrientationScheduleJob';
import { isMsGraphConfigured } from './config/msGraph.config';

// Load .env from parent directory (mapping-app-v2/.env)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Initialize file storage
console.log('📁 Initializing file-based persistence...');
FileStorage.readAllRecords();

const app = express();

// Middleware - CORS enabled for all origins
app.use(cors({
  origin: '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Request logging for debugging
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Dummy login middleware
const loginRequired = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const credentials = Buffer.from(authHeader.replace('Basic ', ''), 'base64').toString('utf-8');
  const [username, password] = credentials.split(':');

  const envUsername = process.env.APP_USERNAME || 'admin';
  const envPassword = process.env.APP_PASSWORD || 'password';

  if (username === envUsername && password === envPassword) {
    next();
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
};

console.log('✓ File-based persistence initialized successfully');

// Routes
app.post('/api/login', (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const envUsername = process.env.APP_USERNAME || 'admin';
    const envPassword = process.env.APP_PASSWORD || 'password';

    if (username === envUsername && password === envPassword) {
      res.json({
        success: true,
        token: Buffer.from(`${username}:${password}`).toString('base64'),
      });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected routes
app.use('/api/settings', loginRequired, settingsRouter);
app.use('/api/mapping', loginRequired, mappingRouter);
app.use('/api/runlogs', loginRequired, runLogsRouter);
app.use('/api/events', eventsRouter); // Events can be called externally without auth

// 🆕 Email and Scheduler routes (no auth required for integration)
// Create separate router instances to avoid route conflicts
app.use('/api/emails', emailRouter);
app.use('/api/scheduler', schedulerRouter);
app.use('/api/email-templates', emailTemplatesRouter);

// 🆕 Orientation scheduling routes (no auth required for initial schedule)
app.use('/api/orientation', orientationRouter);

// 🆕 Outlook orientation scheduling routes (new feature)
app.use('/api/outlook-orientation', outlookOrientationRouter);

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', persistence: 'file-based' });
});

// Serve static files from frontend build
const frontendBuildPath = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendBuildPath));

// Serve React app for all non-API routes
app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(frontendBuildPath, 'index.html'));
});

// Global error handler - MUST be last
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err.message, err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// Start server
const PORT = parseInt(process.env.PORT || '5001', 10);
const HOST = '0.0.0.0'; // Listen on all network interfaces

app.listen(PORT, HOST, () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
  console.log(`🌐 Network accessible - CORS enabled for all origins`);
  console.log(`📦 Using file-based persistence (results.json)`);
  console.log(`✓ MongoDB removed - no database dependencies`);
  
  // 🆕 Start enhanced orientation email scheduler (7-day logic)
  console.log('\n🔄 Initializing orientation email scheduler with 7-day logic...');
  OrientationEmailScheduler.start();
  console.log('✅ Scheduler initialized and ready\n');

  // 🆕 Start Outlook orientation scheduling job (new feature)
  if (isMsGraphConfigured()) {
    console.log('🔄 Initializing Outlook orientation scheduling job...');
    OutlookOrientationScheduleJob.start();
    console.log('✅ Outlook orientation job started (runs daily at 7:00 AM)\n');
  } else {
    console.log('ℹ️ Outlook orientation scheduling not configured (skipping)');
    console.log('   Set MS_GRAPH_* environment variables to enable this feature\n');
  }
});

export default app;
