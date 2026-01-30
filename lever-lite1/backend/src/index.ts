import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth";
import candidatesRoutes from "./routes/candidates";
import os from "os";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const NODE_ENV = process.env.NODE_ENV || "development";

// Get local network IPs for this machine
const getLocalIPs = (): string[] => {
  const interfaces = os.networkInterfaces();
  const ips: string[] = [];
  
  for (const name of Object.keys(interfaces)) {
    const iface = interfaces[name];
    if (!iface) continue;
    
    for (const addr of iface) {
      // Skip internal/non-IPv4 addresses
      if (addr.family === 'IPv4' && !addr.internal) {
        ips.push(addr.address);
      }
    }
  }
  return ips;
};

// Dynamic CORS origin validator
const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // Get current local IPs
    const localIPs = getLocalIPs();
    
    // Development: Allow localhost, 127.0.0.1, local IPs, and local network ranges
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:5000',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
      'http://127.0.0.1:5000',
      ...localIPs.map(ip => `http://${ip}:3000`),
      ...localIPs.map(ip => `http://${ip}:3001`),
      ...localIPs.map(ip => `http://${ip}:5000`)
    ];

    // Production: Use environment variable for allowed origins
    if (NODE_ENV === 'production' && process.env.ALLOWED_ORIGINS) {
      const productionOrigins = process.env.ALLOWED_ORIGINS.split(',');
      allowedOrigins.push(...productionOrigins);
    }

    // Allow requests with no origin (mobile apps, Postman, curl)
    if (!origin) {
      return callback(null, true);
    }

    // Check if origin matches localhost/127.0.0.1 or local IP pattern
    const isLocalhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const isLocalNetwork = /^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin) ||
                          /^http:\/\/10\.\d+\.\d+\.\d+(:\d+)?$/.test(origin) ||
                          /^http:\/\/172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+(:\d+)?$/.test(origin);

    if (allowedOrigins.includes(origin) || isLocalhost || (NODE_ENV === 'development' && isLocalNetwork)) {
      callback(null, true);
    } else {
      console.warn(`⚠️  CORS blocked origin: ${origin}`);
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 600 // Cache preflight requests for 10 minutes
};

app.use(cors(corsOptions));
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/candidates", candidatesRoutes);

// Health check
app.get("/health", (req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Start server - Bind to all network interfaces for remote access
app.listen(PORT, '0.0.0.0', () => {
  const localIPs = getLocalIPs();
  
  console.log('\n🚀 Backend Server Started');
  console.log('═'.repeat(50));
  console.log(`📍 Port: ${PORT}`);
  console.log(`🌍 Environment: ${NODE_ENV}`);
  console.log(`\n📱 Access URLs:`);
  console.log(`   Local:           http://localhost:${PORT}`);
  console.log(`   Loopback:        http://127.0.0.1:${PORT}`);
  
  if (localIPs.length > 0) {
    console.log(`\n🏠 Network Access:`);
    localIPs.forEach(ip => {
      console.log(`   http://${ip}:${PORT}`);
    });
  }
  
  console.log(`\n✅ CORS Configuration: Dynamic origin validation`);
  console.log(`   - Localhost: ✓`);
  console.log(`   - 127.0.0.1: ✓`);
  console.log(`   - Local Network IPs: ${NODE_ENV === 'development' ? '✓' : '✗ (production only)'}`);
  console.log('═'.repeat(50) + '\n');
});
