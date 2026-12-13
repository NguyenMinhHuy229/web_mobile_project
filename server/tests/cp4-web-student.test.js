const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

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

test('Login page renders form and unauthenticated /student/:code redirects to /login', async () => {
  const loginRes = await fetch(`${baseUrl}/login`);
  assert.equal(loginRes.status, 200);
  const loginHtml = await loginRes.text();
  assert.match(loginHtml, /id="login-form"/);
  assert.match(loginHtml, /src="\/login\.js"/);

  const redirRes = await fetch(`${baseUrl}/student/HS001`, { redirect: 'manual' });
  assert.equal(redirRes.status, 302);
  assert.equal(redirRes.headers.get('location'), '/login');
});

test('Student page enforces IDOR on HTML route and allows admin to open multiple student codes', async () => {
  const hs1Cookie = await loginCookie('HS001', '123456');

  const ownRes = await fetch(`${baseUrl}/student/HS001`, { headers: { Cookie: hs1Cookie } });
  assert.equal(ownRes.status, 200);
  const ownHtml = await ownRes.text();
  assert.match(ownHtml, /id="grade-table"/);
  assert.match(ownHtml, /id="comment-form"/);
  assert.match(ownHtml, /data-student-code="HS001"/);
  assert.match(ownHtml, /src="\/student\.js"/);

  // User accessing another student's HTML page -> 403
  const otherRes = await fetch(`${baseUrl}/student/HS002`, { headers: { Cookie: hs1Cookie } });
  assert.equal(otherRes.status, 403);

  // Admin can open both HS001 and HS002
  const adminCookie = await loginCookie('admin', 'Admin@123');
  const a1 = await fetch(`${baseUrl}/student/HS001`, { headers: { Cookie: adminCookie } });
  const a2 = await fetch(`${baseUrl}/student/HS002`, { headers: { Cookie: adminCookie } });
  assert.equal(a1.status, 200);
  assert.equal(a2.status, 200);
  assert.match(await a2.text(), /data-student-code="HS002"/);
});

test('Review Focus #2: escapeHtml neutralizes XSS payloads and student.js uses escapeHtml for comments', () => {
  const commonCode = fs.readFileSync(path.join(__dirname, '..', 'public', 'common.js'), 'utf8');
  const sandbox = {
    window: {},
    document: { addEventListener: () => {}, cookie: '' },
    setTimeout,
  };
  vm.runInNewContext(commonCode, sandbox);
  const escaped = sandbox.window.App.escapeHtml('<script>alert("xss")</script><img src=x onerror=alert(1)>');
  assert.doesNotMatch(escaped, /<script>/i);
  assert.doesNotMatch(escaped, /<img/i);
  assert.match(escaped, /&lt;script&gt;/);

  const studentJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'student.js'), 'utf8');
  assert.match(studentJs, /escapeHtml/);
});
