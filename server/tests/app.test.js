const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const { app } = require('../server');
const { pool, FIXED_SUBJECTS, calcSubjectAvg, classifyAverage } = require('../db');
const { hashPassword, verifyPassword, signToken, verifyToken } = require('../auth');

let server;
let baseUrl;

function extractCookie(res) {
  const raw = res.headers.get('set-cookie');
  return raw ? raw.split(';')[0] : '';
}

async function loginAs(username, password) {
  const res = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return { status: res.status, data: await res.json(), cookie: extractCookie(res) };
}

async function getTotalViews() {
  const [[row]] = await pool.query("SELECT info_value FROM site_info WHERE info_key = 'total_views'");
  return Number(row ? row.info_value : 0);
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

test('1. DB helpers, password scrypt hashing, JWT and 6 MySQL tables', async () => {
  assert.equal(FIXED_SUBJECTS.length, 8);
  assert.equal(calcSubjectAvg(8, 8.5, 9), 8.67);
  assert.equal(classifyAverage(8.0), 'Tốt');
  assert.equal(classifyAverage(6.5), 'Khá');
  assert.equal(classifyAverage(5.0), 'Đạt');
  assert.equal(classifyAverage(4.9), 'Chưa đạt');

  const h1 = hashPassword('Admin@123');
  const h2 = hashPassword('Admin@123');
  assert.notEqual(h1, h2);
  assert.equal(verifyPassword('Admin@123', h1), true);
  assert.equal(verifyPassword('wrong', h1), false);

  const token = signToken({ id: 1, username: 'HS001', full_name: 'A', role: 'user', student_code: 'HS001' });
  assert.equal(verifyToken(token).username, 'HS001');
  assert.equal(verifyToken('bad.token'), null);

  const [tables] = await pool.query('SHOW TABLES');
  assert.deepEqual(
    tables.map((r) => Object.values(r)[0]).sort(),
    ['comments', 'contacts', 'grades', 'site_info', 'students', 'users']
  );
});

test('2. Auth, empty-body 400 guard, IDOR protection and role separation', async () => {
  const noBody = await fetch(`${baseUrl}/api/login`, { method: 'POST' });
  assert.equal(noBody.status, 400);

  const bad = await loginAs('admin', 'wrong');
  assert.equal(bad.status, 401);

  const hs1 = await loginAs('HS001', '123456');
  assert.equal(hs1.status, 200);
  assert.ok(hs1.data.token);

  const admin = await loginAs('admin', 'Admin@123');
  assert.equal(admin.status, 200);

  // Unauth -> 401
  assert.equal((await fetch(`${baseUrl}/api/students/HS001`)).status, 401);

  // User viewing another student (Session & JWT) -> 403
  assert.equal((await fetch(`${baseUrl}/api/students/HS002`, { headers: { Cookie: hs1.cookie } })).status, 403);
  assert.equal(
    (await fetch(`${baseUrl}/api/students/HS002`, { headers: { Authorization: `Bearer ${hs1.data.token}` } })).status,
    403
  );

  // User calling admin API -> 403
  assert.equal(
    (await fetch(`${baseUrl}/api/admin/overview`, { headers: { Authorization: `Bearer ${hs1.data.token}` } })).status,
    403
  );

  // Admin cannot submit student rating/comment -> 403
  const adminComment = await fetch(`${baseUrl}/api/students/HS001/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.data.token}` },
    body: JSON.stringify({ author_name: 'Admin', author_email: 'a@school.edu.vn', content: 'Test', rating: 5 }),
  });
  assert.equal(adminComment.status, 403);

  // Admin can view multiple student codes with distinct content
  const s1 = await (await fetch(`${baseUrl}/api/students/HS001`, { headers: { Authorization: `Bearer ${admin.data.token}` } })).json();
  const s2 = await (await fetch(`${baseUrl}/api/students/HS002`, { headers: { Authorization: `Bearer ${admin.data.token}` } })).json();
  assert.notEqual(s1.student.full_name, s2.student.full_name);
  assert.equal(s1.grades.HK1.length, 8);
});

test('3. Student comment, public contact, and admin grade/content/comment management', async () => {
  const hs1 = await loginAs('HS001', '123456');
  const admin = await loginAs('admin', 'Admin@123');
  const adminHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.data.token}` };

  // Contact form
  const ctRes = await fetch(`${baseUrl}/api/contacts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sender_name: 'Khach test', email: 'k@test.com', message: 'Hoi lich thi' }),
  });
  assert.equal(ctRes.status, 201);
  const ctData = await ctRes.json();
  await pool.query('DELETE FROM contacts WHERE id = ?', [ctData.id]);

  // Student comment (invalid rating -> 400; valid -> 201; admin deletes it)
  const badCmt = await fetch(`${baseUrl}/api/students/HS001/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hs1.data.token}` },
    body: JSON.stringify({ author_name: 'Minh Anh', author_email: 'hs001@school.edu.vn', content: 'Test', rating: 6 }),
  });
  assert.equal(badCmt.status, 400);

  const okCmt = await fetch(`${baseUrl}/api/students/HS001/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hs1.data.token}` },
    body: JSON.stringify({ author_name: 'Minh Anh', author_email: 'hs001@school.edu.vn', content: 'Test hop le', rating: 5 }),
  });
  assert.equal(okCmt.status, 201);
  const cmtData = await okCmt.json();

  const delCmt = await fetch(`${baseUrl}/api/admin/comments/${cmtData.comment.id}`, {
    method: 'DELETE',
    headers: adminHeaders,
  });
  assert.equal(delCmt.status, 200);

  // Admin grade validation (blank string / boolean / out of range -> 400; valid -> 200)
  for (const badVal of ['   ', false, 11, -1]) {
    const r = await fetch(`${baseUrl}/api/admin/grades`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        student_code: 'HS001',
        semester: 'HK1',
        subject_name: 'Toán học',
        tx_score: badVal,
        midterm_score: 9,
        final_score: 9.2,
      }),
    });
    assert.equal(r.status, 400);
  }

  const okGrade = await fetch(`${baseUrl}/api/admin/grades`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      student_code: 'HS001',
      semester: 'HK1',
      subject_name: 'Toán học',
      tx_score: 8.5,
      midterm_score: 9.0,
      final_score: 9.2,
    }),
  });
  assert.equal(okGrade.status, 200);
});

test('4. HTML pages: simple basic tags, role UI separation, view counter, responsive CSS, popup cookie & XSS', async () => {
  const v0 = await getTotalViews();
  const homeHtml = await (await fetch(`${baseUrl}/`)).text();
  assert.equal(await getTotalViews(), v0 + 1);

  const aboutHtml = await (await fetch(`${baseUrl}/about`)).text();
  assert.equal(await getTotalViews(), v0 + 2);

  // Static files, API and 302 redirect must NOT increment views
  await fetch(`${baseUrl}/style.css`);
  await fetch(`${baseUrl}/common.js`);
  await fetch(`${baseUrl}/api/info`);
  const redir = await fetch(`${baseUrl}/admin`, { redirect: 'manual' });
  assert.equal(redir.status, 302);
  assert.equal(await getTotalViews(), v0 + 2);

  // Check student & admin HTML views
  const hs1 = await loginAs('HS001', '123456');
  const admin = await loginAs('admin', 'Admin@123');

  const hs1Html = await (await fetch(`${baseUrl}/student/HS001`, { headers: { Cookie: hs1.cookie } })).text();
  assert.match(hs1Html, /id="comment-form"/);
  assert.match(hs1Html, /id="comment-form-wrap"/);
  assert.equal((await fetch(`${baseUrl}/student/HS002`, { headers: { Cookie: hs1.cookie } })).status, 403);
  assert.equal((await fetch(`${baseUrl}/admin`, { headers: { Cookie: hs1.cookie } })).status, 403);

  const adminStudentHtml = await (await fetch(`${baseUrl}/student/HS002`, { headers: { Cookie: admin.cookie } })).text();
  assert.match(adminStudentHtml, /id="admin-controls"/);
  assert.match(adminStudentHtml, /id="student-switcher"/);

  const adminHtml = await (await fetch(`${baseUrl}/admin`, { headers: { Cookie: admin.cookie } })).text();
  assert.match(adminHtml, /id="stat-views"/);
  assert.match(adminHtml, /id="grade-form"/);
  assert.match(adminHtml, /id="info-form"/);
  assert.match(adminHtml, /id="admin-comments-tbody"/);

  // Zero EJS tags, zero advanced/unwanted tags, zero real school name, zero UI frameworks
  for (const html of [homeHtml, aboutHtml, hs1Html, adminHtml]) {
    assert.doesNotMatch(html, /<%|Chu Văn An|aria-|\srole=|<svg|<article|<aside|bootstrap|tailwind|jquery/i);
  }

  // Responsive 1200px & 800px + 60s popup cookie + escapeHtml XSS
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'style.css'), 'utf8');
  assert.match(css, /@media\s*\(\s*max-width:\s*1200px\s*\)/);
  assert.match(css, /@media\s*\(\s*max-width:\s*800px\s*\)/);

  const commonCode = fs.readFileSync(path.join(__dirname, '..', 'public', 'common.js'), 'utf8');
  assert.match(commonCode, /POPUP_DELAY_MS\s*=\s*60000/);
  assert.match(commonCode, /hide_promo_popup/);

  const sandbox = { window: {}, document: { addEventListener: () => {}, cookie: '' }, setTimeout };
  vm.runInNewContext(commonCode, sandbox);
  const safe = sandbox.window.App.escapeHtml('<script>alert(1)</script>');
  assert.equal(safe, '&lt;script&gt;alert(1)&lt;/script&gt;');
});
