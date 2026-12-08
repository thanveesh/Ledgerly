'use strict';

function send(res, status, obj, extra) {
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  }, extra || {}));
  res.end(JSON.stringify(obj));
}

const fail = (res, status, error, extra) => send(res, status, Object.assign({ error }, extra || {}));

module.exports = { send, fail };
