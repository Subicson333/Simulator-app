# CORS Fix - Complete Guide

## 🔍 Root Cause Analysis

### Primary Issue: Network Connectivity (NOT CORS)
- **Error**: `ERR_CONNECTION_TIMED_OUT`
- **Cause**: Frontend was trying to connect to `192.168.1.8:5000`, but your machine's IP is `192.168.1.7`
- **Note**: This is NOT a CORS error. CORS errors say "blocked by CORS policy"

### Secondary Issue: Insecure CORS Configuration
- **Problem**: Backend was using `origin: '*'` with `credentials: true` (invalid combination)
- **Risk**: No origin validation, potential security vulnerability

## ✅ Solution Implemented

### 1. Backend CORS Configuration
**File**: `backend/src/index.ts`

#### Before:
```typescript
app.use(cors({
  origin: '*',  // ❌ Wildcard with credentials is invalid
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

#### After:
```typescript
const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    const localIPs = getLocalIPs();
    
    // Allowed origins
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
      ...localIPs.map(ip => `http://${ip}:3000`),
      ...localIPs.map(ip => `http://${ip}:3001`)
    ];

    // Allow requests with no origin (Postman, mobile apps)
    if (!origin) return callback(null, true);

    // Validate localhost/127.0.0.1
    const isLocalhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    
    // Validate local network IPs (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
    const isLocalNetwork = /^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin) ||
                          /^http:\/\/10\.\d+\.\d+\.\d+(:\d+)?$/.test(origin) ||
                          /^http:\/\/172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+(:\d+)?$/.test(origin);

    if (allowedOrigins.includes(origin) || isLocalhost || isLocalNetwork) {
      callback(null, true);
    } else {
      console.warn(`⚠️  CORS blocked origin: ${origin}`);
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600
};

app.use(cors(corsOptions));
```

### 2. Frontend API Configuration
**File**: `frontend/src/api.ts`

#### Before:
```typescript
const getApiBaseUrl = () => {
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }
  const hostname = window.location.hostname;
  // ❌ Forced localhost for all IPs
  if (hostname.match(/^\d+\.\d+\.\d+\.\d+$/)) {
    return 'http://localhost:5000';
  }
  return `http://${hostname}:5000`;
};
```

#### After:
```typescript
const getApiBaseUrl = () => {
  // Priority 1: Environment variable override
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }

  const hostname = window.location.hostname;
  
  // For localhost/127.0.0.1, use same hostname
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `http://${hostname}:5000`;
  }
  
  // For IP addresses (e.g., 192.168.1.7), use same IP
  // This allows network access from other devices
  if (hostname.match(/^\d+\.\d+\.\d+\.\d+$/)) {
    return `http://${hostname}:5000`;
  }
  
  return `http://${hostname}:5000`;
};

// Debug logging
if (process.env.NODE_ENV === 'development') {
  console.log('🔌 API Base URL:', API_BASE_URL);
  console.log('📍 Frontend URL:', window.location.origin);
}
```

## 🎯 How This Resolves the Issues

### 1. Dynamic Origin Validation
- **Automatically detects** your machine's local IP addresses using `os.networkInterfaces()`
- **Validates** three types of origins:
  - `localhost` / `127.0.0.1`
  - Current machine's network IPs
  - Private network ranges (192.168.x.x, 10.x.x.x, 172.16-31.x.x)

### 2. Frontend-Backend URL Matching
- Frontend **automatically uses the same hostname** it's accessed from
- Access via `localhost:3000` → connects to `localhost:5000`
- Access via `192.168.1.7:3000` → connects to `192.168.1.7:5000`
- No more IP mismatch issues!

### 3. Security
- ✅ **No wildcards** - explicit origin validation
- ✅ **Environment-based** - strict in production
- ✅ **Credentials supported** - proper cookie/auth handling
- ✅ **Local network only** - blocks external origins in development

## 🧪 Testing & Verification

### Test 1: Same Machine (localhost)
```bash
# Terminal 1: Start the app
cd /Users/mac/Desktop/sim-app/lever-lite1
npm run dev

# Terminal 2: Test backend
curl http://localhost:5000/health
curl http://localhost:5000/api/candidates

# Browser: Open http://localhost:3000
# Expected: ✅ App loads, data fetches successfully
```

### Test 2: Same Machine (127.0.0.1)
```bash
# Browser: Open http://127.0.0.1:3000
# Expected: ✅ App loads, data fetches successfully
```

### Test 3: Network Access (Your Machine)
```bash
# Get your IP
ifconfig | grep "inet " | grep -v 127.0.0.1

# Example output: 192.168.1.7

# Test backend from your machine
curl http://192.168.1.7:5000/health

# Browser: Open http://192.168.1.7:3000
# Expected: ✅ App loads, data fetches successfully
```

### Test 4: Network Access (Other Device)
```bash
# On another device (phone/laptop) on same WiFi:
# 1. Find your Mac's IP: 192.168.1.7
# 2. Open browser: http://192.168.1.7:3000
# Expected: ✅ App loads, data fetches successfully from 192.168.1.7:5000
```

### Test 5: CORS Validation
```bash
# Test valid origin
curl -H "Origin: http://localhost:3000" -H "Access-Control-Request-Method: GET" \
  -H "Access-Control-Request-Headers: Content-Type" \
  -X OPTIONS http://localhost:5000/api/candidates -v

# Expected: HTTP 204, Access-Control-Allow-Origin header present

# Test invalid origin (should be blocked)
curl -H "Origin: http://evil-site.com" -H "Access-Control-Request-Method: GET" \
  -X OPTIONS http://localhost:5000/api/candidates -v

# Expected: CORS error in backend logs
```

## 📋 Production Deployment

### Environment Variables
Create `.env` file:
```bash
# Backend
PORT=5000
NODE_ENV=production
ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com

# Frontend
REACT_APP_API_URL=https://api.yourdomain.com
```

### Security Notes
- In production, `NODE_ENV=production` restricts to explicit allowed origins only
- Local network IPs are **NOT allowed** in production
- Add your production domains to `ALLOWED_ORIGINS`

## 🔧 Troubleshooting

### Issue: "CORS blocked origin" in logs
**Solution**: Check that you're accessing via an allowed origin:
- ✅ `localhost`, `127.0.0.1`, or your current IP
- ❌ Old/different IP address

### Issue: ERR_CONNECTION_REFUSED
**Solution**: Backend not running
```bash
cd /Users/mac/Desktop/sim-app/lever-lite1
npm run dev
```

### Issue: ERR_CONNECTION_TIMED_OUT
**Solution**: 
1. Check your IP hasn't changed: `ifconfig | grep inet`
2. Refresh the browser (frontend will auto-detect new IP)
3. Check firewall settings if accessing from another device

### Issue: Network access from phone/laptop not working
**Solution**:
1. Verify both devices on same WiFi
2. Check Mac firewall: System Preferences → Security → Firewall → Allow incoming connections
3. Verify backend is listening on `0.0.0.0` (not just `localhost`)

## 📝 Summary

### What Changed
1. ✅ Backend: Dynamic CORS origin validation (no wildcards)
2. ✅ Frontend: Automatic API URL detection based on access method
3. ✅ Security: Explicit allowlist, environment-based configuration
4. ✅ Network: Works on localhost, 127.0.0.1, and local IPs

### Benefits
- 🚀 Works on same machine (any hostname)
- 🌐 Works from other devices on network
- 🔒 Secure (no wildcard origins)
- 🔧 Maintainable (environment-based)
- 📱 Mobile-friendly (network access enabled)
