const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const { app } = require('../server');
const { pool } = require('../db');

let server;
let baseUrl;

function extractCookie(res) {
  const raw = res.headers.get('set-cookie');
  return raw ? raw.split(';')[0] : '';
}

async function loginCookie(username, password) {
  const res = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return extractCookie(res);
}

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test('Admin HTML page enforces auth (302), blocks user (403), and renders all dashboard sections for admin', async () => {
  const unauth = await fetch(`${baseUrl}/admin`, { redirect: 'manual' });
  assert.equal(unauth.status, 302);
  assert.equal(unauth.headers.get('location'), '/login');

  const userCookie = await loginCookie('HS001', '123456');
  const forbidden = await fetch(`${baseUrl}/admin`, { headers: { Cookie: userCookie } });
  assert.equal(forbidden.status, 403);

  const adminCookie = await loginCookie('admin', 'Admin@123');
  const ok = await fetch(`${baseUrl}/admin`, { headers: { Cookie: adminCookie } });
  assert.equal(ok.status, 200);
  const html = await ok.text();
  assert.match(html, /id="stat-views"/);
  assert.match(html, /id="students-section"/);
  assert.match(html, /id="grades-section"/);
  assert.match(html, /id="content-section"/);
  assert.match(html, /id="comments-section"/);
  assert.match(html, /id="contacts-section"/);
  assert.match(html, /src="\/admin\.js"/);

  const adminJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.js'), 'utf8');
  assert.match(adminJs, /escapeHtml/);
});
