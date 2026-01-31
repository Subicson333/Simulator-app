@echo off
REM Lever Lite - Automated Setup Script for Windows
REM This script automates the consolidation and setup process

setlocal enabledelayedexpansion

echo.
echo Lever Lite - Unified Setup
echo ==============================
echo.

REM Check if we're in the right directory
if not exist "package.json" (
    echo Error: package.json not found in current directory
    echo Please run this script from the lever-lite1 directory:
    echo   cd \path\to\lever-lite1
    echo   setup.bat
    pause
    exit /b 1
)

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed
    echo Please install Node.js 16+ from https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo + Node.js %NODE_VERSION% found
echo.

for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
echo + npm %NPM_VERSION% found
echo.

echo This script will:
echo 1. Remove old node_modules from backend\ and frontend\
echo 2. Remove compiled artifacts ^(dist\ and build\^)
echo 3. Install all dependencies to root node_modules\
echo 4. Verify the installation
echo.

set /p CONTINUE="Continue? (y/n): "
if /i not "%CONTINUE%"=="y" (
    echo Setup cancelled
    exit /b 0
)

echo.
echo Step 1: Cleaning old installations...
echo.

if exist "backend\node_modules" (
    echo   Removing backend\node_modules\
    rmdir /s /q "backend\node_modules" >nul 2>nul
    echo   + Removed
)

if exist "frontend\node_modules" (
    echo   Removing frontend\node_modules\
    rmdir /s /q "frontend\node_modules" >nul 2>nul
    echo   + Removed
)

if exist "backend\dist" (
    echo   Removing backend\dist\
    rmdir /s /q "backend\dist" >nul 2>nul
    echo   + Removed
)

if exist "frontend\build" (
    echo   Removing frontend\build\
    rmdir /s /q "frontend\build" >nul 2>nul
    echo   + Removed
)

echo.
echo Step 2: Installing root dependencies...
echo ^(This may take 3-5 minutes on first install^)
echo.

call npm install

if %errorlevel% neq 0 (
    echo.
    echo Error: npm install failed
    pause
    exit /b 1
)

echo.
echo + Dependencies installed
echo.
echo Step 3: Verifying installation...
echo.

npx ts-node --version >nul 2>nul
if %errorlevel% equ 0 (
    echo + ts-node available
) else (
    echo - ts-node not found
)

npx tsc --version >nul 2>nul
if %errorlevel% equ 0 (
    echo + TypeScript available
) else (
    echo - TypeScript not found
)

npx react-scripts --version >nul 2>nul
if %errorlevel% equ 0 (
    echo + React Scripts available
) else (
    echo - React Scripts not found
)

echo.
echo ==============================
echo Setup complete!
echo ==============================
echo.
echo Next steps:
echo.
echo 1. Start the application ^(single terminal, both services^):
echo    npm run dev
echo.
echo 2. Open in browser:
echo    Frontend:  http://localhost:3000
echo    Backend:   http://localhost:5000
echo.
echo 3. Stop with Ctrl+C
echo.
echo Other useful commands:
echo    npm run build         - Build for production
echo    npm start            - Start production build
echo    npm run dev:backend  - Backend only
echo    npm run dev:frontend - Frontend only
echo    npm run clean        - Remove node_modules and builds
echo.
echo Read more in CONSOLIDATION_GUIDE.md
echo.
pause
