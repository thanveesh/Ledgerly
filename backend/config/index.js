'use strict';

const path = require('node:path');

const backendRoot = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(backendRoot, '.env') });

module.exports = {
  port: Number(process.env.PORT) || 3000,
  staticRoot: path.resolve(process.env.STATIC_DIR || path.join(backendRoot, '..', 'frontend')),
  secureCookies: process.env.COOKIE_SECURE === '1' || process.env.NODE_ENV === 'production',
  allowedOrigins: (process.env.ALLOWED_ORIGIN || '').split(',').map(origin => origin.trim()).filter(Boolean)
};
