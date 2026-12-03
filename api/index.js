'use strict';

const { handleRequest } = require('../backend/server');

module.exports = async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/index') {
    const route = url.searchParams.get('path') || '';
    if (route === '__config') {
      req.url = '/js/config.js';
    } else if (/^[A-Za-z0-9_/-]*$/.test(route)) {
      req.url = '/api/' + route;
    } else {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Invalid route');
    }
  }
  return handleRequest(req, res);
};
