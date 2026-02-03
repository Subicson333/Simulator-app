"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const settings_1 = __importDefault(require("./routes/settings"));
const mapping_1 = __importDefault(require("./routes/mapping"));
const runlogs_1 = __importDefault(require("./routes/runlogs"));
const events_1 = __importDefault(require("./routes/events"));
const orientation_1 = __importDefault(require("./routes/orientation"));
const scheduler_1 = __importDefault(require("./routes/scheduler"));
const emails_1 = __importDefault(require("./routes/emails"));
const emailTemplates_1 = __importDefault(require("./routes/emailTemplates"));
const outlookOrientation_1 = __importDefault(require("./routes/outlookOrientation"));
const fileStorage_1 = require("./utils/fileStorage");
const OrientationEmailScheduler_1 = __importDefault(require("./services/OrientationEmailScheduler"));
const OutlookOrientationScheduleJob_1 = __importDefault(require("./jobs/OutlookOrientationScheduleJob"));
const msGraph_config_1 = require("./config/msGraph.config");
// Load .env from parent directory (mapping-app-v2/.env)
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../.env') });
// Initialize file storage
console.log('📁 Initializing file-based persistence...');
fileStorage_1.FileStorage.readAllRecords();
const app = (0, express_1.default)();
// Middleware - CORS enabled for all origins
app.use((0, cors_1.default)({
    origin: '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ limit: '10mb', extended: true }));
// Request logging for debugging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});
// Dummy login middleware
const loginRequired = (req, res, next) => {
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
    }
    else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
};
console.log('✓ File-based persistence initialized successfully');
// Routes
app.post('/api/login', (req, res) => {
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
        }
        else {
            res.status(401).json({ error: 'Invalid credentials' });
        }
    }
    catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Protected routes
app.use('/api/settings', loginRequired, settings_1.default);
app.use('/api/mapping', loginRequired, mapping_1.default);
app.use('/api/runlogs', loginRequired, runlogs_1.default);
app.use('/api/events', events_1.default); // Events can be called externally without auth
// 🆕 Email and Scheduler routes (no auth required for integration)
// Create separate router instances to avoid route conflicts
app.use('/api/emails', emails_1.default);
app.use('/api/scheduler', scheduler_1.default);
app.use('/api/email-templates', emailTemplates_1.default);
// 🆕 Orientation scheduling routes (no auth required for initial schedule)
app.use('/api/orientation', orientation_1.default);
// 🆕 Outlook orientation scheduling routes (new feature)
app.use('/api/outlook-orientation', outlookOrientation_1.default);
// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', persistence: 'file-based' });
});
// Serve static files from frontend build
const frontendBuildPath = path_1.default.join(__dirname, '../../frontend/dist');
app.use(express_1.default.static(frontendBuildPath));
// Serve React app for all non-API routes
app.get('*', (req, res) => {
    res.sendFile(path_1.default.join(frontendBuildPath, 'index.html'));
});
// Global error handler - MUST be last
app.use((err, req, res, next) => {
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
    OrientationEmailScheduler_1.default.start();
    console.log('✅ Scheduler initialized and ready\n');
    // 🆕 Start Outlook orientation scheduling job (new feature)
    if ((0, msGraph_config_1.isMsGraphConfigured)()) {
        console.log('🔄 Initializing Outlook orientation scheduling job...');
        OutlookOrientationScheduleJob_1.default.start();
        console.log('✅ Outlook orientation job started (runs daily at 7:00 AM)\n');
    }
    else {
        console.log('ℹ️ Outlook orientation scheduling not configured (skipping)');
        console.log('   Set MS_GRAPH_* environment variables to enable this feature\n');
    }
});
exports.default = app;
//# sourceMappingURL=index.js.map