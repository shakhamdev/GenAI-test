@echo off
echo Starting Script to PPT Video Automation System...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: npm is not installed
    pause
    exit /b 1
)

REM Check if .env file exists
if not exist ".env" (
    echo Warning: .env file not found
    echo Please copy env.example to .env and configure your API keys
    echo.
)

REM Create required directories
if not exist "uploads" mkdir uploads
if not exist "generated" mkdir generated
if not exist "output" mkdir output

echo Installing dependencies...
npm install

echo.
echo Starting the server...
echo Open http://localhost:3000 in your browser
echo Press Ctrl+C to stop the server
echo.

npm start

pause
