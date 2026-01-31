#!/bin/bash

# Lever Lite - Automated Setup Script
# This script automates the consolidation and setup process

set -e  # Exit on error

echo "🚀 Lever Lite - Unified Setup"
echo "=============================="
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Error: package.json not found in current directory${NC}"
    echo "Please run this script from the lever-lite1 directory:"
    echo "  cd /path/to/lever-lite1"
    echo "  bash setup.sh"
    exit 1
fi

# Detect Node.js version
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    echo "Please install Node.js 16+ from https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v)
echo -e "${BLUE}✓ Node.js ${NODE_VERSION} found${NC}"

# Check npm version
NPM_VERSION=$(npm -v)
echo -e "${BLUE}✓ npm ${NPM_VERSION} found${NC}"
echo ""

# Ask for confirmation
echo -e "${YELLOW}This script will:${NC}"
echo "1. Remove old node_modules from backend/ and frontend/"
echo "2. Remove compiled artifacts (dist/ and build/)"
echo "3. Install all dependencies to root node_modules/"
echo "4. Verify the installation"
echo ""

read -p "Continue? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}Setup cancelled${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}Step 1: Cleaning old installations...${NC}"

if [ -d "backend/node_modules" ]; then
    echo "  Removing backend/node_modules/"
    rm -rf backend/node_modules
    echo -e "  ${GREEN}✓ Removed${NC}"
fi

if [ -d "frontend/node_modules" ]; then
    echo "  Removing frontend/node_modules/"
    rm -rf frontend/node_modules
    echo -e "  ${GREEN}✓ Removed${NC}"
fi

if [ -d "backend/dist" ]; then
    echo "  Removing backend/dist/"
    rm -rf backend/dist
    echo -e "  ${GREEN}✓ Removed${NC}"
fi

if [ -d "frontend/build" ]; then
    echo "  Removing frontend/build/"
    rm -rf frontend/build
    echo -e "  ${GREEN}✓ Removed${NC}"
fi

echo ""
echo -e "${BLUE}Step 2: Installing root dependencies...${NC}"
echo "(This may take 3-5 minutes on first install)"
echo ""

npm install

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✓ Dependencies installed${NC}"
else
    echo -e "${RED}❌ npm install failed${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}Step 3: Verifying installation...${NC}"

# Check for key tools
if npx ts-node --version &> /dev/null; then
    echo -e "${GREEN}✓ ts-node available${NC}"
else
    echo -e "${RED}❌ ts-node not found${NC}"
fi

if npx tsc --version &> /dev/null; then
    echo -e "${GREEN}✓ TypeScript available${NC}"
else
    echo -e "${RED}❌ TypeScript not found${NC}"
fi

if npx react-scripts --version &> /dev/null; then
    echo -e "${GREEN}✓ React Scripts available${NC}"
else
    echo -e "${RED}❌ React Scripts not found${NC}"
fi

echo ""
echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo ""
echo "1. Start the application (single terminal, both services):"
echo -e "   ${BLUE}npm run dev${NC}"
echo ""
echo "2. Open in browser:"
echo -e "   ${BLUE}Frontend:  http://localhost:3000${NC}"
echo -e "   ${BLUE}Backend:   http://localhost:5000${NC}"
echo ""
echo "3. Stop with Ctrl+C"
echo ""
echo -e "${YELLOW}Other useful commands:${NC}"
echo -e "   ${BLUE}npm run build${NC}         - Build for production"
echo -e "   ${BLUE}npm start${NC}            - Start production build"
echo -e "   ${BLUE}npm run dev:backend${NC}  - Backend only"
echo -e "   ${BLUE}npm run dev:frontend${NC} - Frontend only"
echo -e "   ${BLUE}npm run clean${NC}        - Remove node_modules and builds"
echo ""
echo "📖 Read more in CONSOLIDATION_GUIDE.md"
echo ""
