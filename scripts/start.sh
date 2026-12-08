#!/bin/sh
# Starts Ledgerly (needs Node 20+). Then open http://localhost:3000
cd "$(dirname "$0")/.." && node backend/server.js
