@echo off
rem Starts Ledgerly (needs Node 20+). Then open http://localhost:3000
cd /d "%~dp0.."
node backend\server.js
