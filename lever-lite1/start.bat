@echo off
REM Lever Lite Mock App - Start Script (Windows)
REM Starts both backend and frontend in parallel

echo Starting Lever Lite Mock App...
echo.

REM Install dependencies if needed
if not exist "backend\node_modules" (
    echo Installing backend dependencies...
    cd backend
    call npm install
    cd ..
)

if not exist "frontend\node_modules" (
    echo Installing frontend dependencies...
    cd frontend
    call npm install
    cd ..
)

REM Create .env files if they don't exist
if not exist "backend\.env" (
    echo Creating backend\.env from template...
    copy backend\.env.example backend\.env
)

echo.
echo Starting backend server (port 5000)...
cd backend
start cmd /k "npm run dev"

cd..
timeout /t 2 /nobreak

echo Starting frontend server (port 3000)...
cd frontend
start cmd /k "npm start"

cd..

echo.
echo Lever Lite is starting up...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.
pause
