const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const { app } = require('../server');
const { pool, FIXED_SUBJECTS, calcSubjectAvg, classifyAverage } = require('../db');
const { hashPassword, signToken } = require('../auth');

let server;
let baseUrl;

function getCookie(res) {
  const raw = res.headers.get('set-cookie');
  return raw ? raw.split(';')[0] : '';
}

async function loginAs(username, password) {
  const res = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return { status: res.status, data: await res.json(), cookie: getCookie(res) };
}

async function getTotalViews() {
  const [[row]] = await pool.query('SELECT total_views FROM site_stats WHERE id = 1');
  return Number(row.total_views);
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

test('1. DB helpers, SHA-256 hash, JWT and MySQL tables', async () => {
  assert.equal(FIXED_SUBJECTS.length, 8);
  assert.equal(calcSubjectAvg(8, 8.5, 9), 8.67);
  assert.equal(classifyAverage(8.0), 'Tốt');
  assert.equal(classifyAverage(6.5), 'Khá');
  assert.equal(classifyAverage(5.0), 'Đạt');
  assert.equal(classifyAverage(4.9), 'Chưa đạt');

  assert.equal(hashPassword('123456').length, 64);
  assert.ok(signToken({ id: 1, username: 'HS001', role: 'user', student_code: 'HS001' }));

  const [tables] = await pool.query('SHOW TABLES');
  assert.deepEqual(
    tables.map((r) => Object.values(r)[0]).sort(),
    ['comments', 'contacts', 'grades', 'site_info', 'site_stats', 'students', 'users']
  );
});

test('2. Auth, IDOR protection and role separation (Session & JWT)', async () => {
  assert.equal((await fetch(`${baseUrl}/api/login`, { method: 'POST' })).status, 400);
  assert.equal((await loginAs('admin', 'wrong')).status, 401);

  const hs1 = await loginAs('HS001', '123456');
  const admin = await loginAs('admin', 'Admin@123');
  assert.equal(hs1.status, 200);
  assert.equal(admin.status, 200);

  // Chưa đăng nhập -> 401
  assert.equal((await fetch(`${baseUrl}/api/students/HS001`)).status, 401);

  // User xem trộm điểm HS002 (Session & JWT) -> 403
  assert.equal((await fetch(`${baseUrl}/api/students/HS002`, { headers: { Cookie: hs1.cookie } })).status, 403);
  assert.equal(
    (await fetch(`${baseUrl}/api/students/HS002`, { headers: { Authorization: `Bearer ${hs1.data.token}` } })).status,
    403
  );

  // User gọi API admin -> 403
  assert.equal(
    (await fetch(`${baseUrl}/api/admin/overview`, { headers: { Authorization: `Bearer ${hs1.data.token}` } })).status,
    403
  );

  // Admin không gửi đánh giá bảng điểm -> 403
  const adminCmt = await fetch(`${baseUrl}/api/students/HS001/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.data.token}` },
    body: JSON.stringify({ author_name: 'Admin', author_email: 'a@school.edu.vn', content: 'Test', rating: 5 }),
  });
  assert.equal(adminCmt.status, 403);

  // Admin xem được nhiều mã HS khác nhau
  const s1 = await (await fetch(`${baseUrl}/api/students/HS001`, { headers: { Authorization: `Bearer ${admin.data.token}` } })).json();
  const s2 = await (await fetch(`${baseUrl}/api/students/HS002`, { headers: { Authorization: `Bearer ${admin.data.token}` } })).json();
  assert.notEqual(s1.student.full_name, s2.student.full_name);
  assert.equal(s1.grades.HK1.length, 8);
});

test('3. Student comment, public contact, and admin grade/content/comment management', async () => {
  const hs1 = await loginAs('HS001', '123456');
  const admin = await loginAs('admin', 'Admin@123');
  const adminHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.data.token}` };

  const ctRes = await fetch(`${baseUrl}/api/contacts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sender_name: 'Test', email: 't@test.com', message: 'Xin chao' }),
  });
  assert.equal(ctRes.status, 201);
  const ctData = await ctRes.json();
  await pool.query('DELETE FROM contacts WHERE id = ?', [ctData.id]);

  const okCmt = await fetch(`${baseUrl}/api/students/HS001/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hs1.data.token}` },
    body: JSON.stringify({ author_name: 'Minh Anh', author_email: 'hs001@school.edu.vn', content: 'Test OK', rating: 5 }),
  });
  assert.equal(okCmt.status, 201);
  const cmtData = await okCmt.json();

  const delCmt = await fetch(`${baseUrl}/api/admin/comments/${cmtData.comment.id}`, {
    method: 'DELETE',
    headers: adminHeaders,
  });
  assert.equal(delCmt.status, 200);

  const badGrade = await fetch(`${baseUrl}/api/admin/grades`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ student_code: 'HS001', semester: 'HK1', subject_name: 'Toán học', tx_score: 11, midterm_score: 9, final_score: 9 }),
  });
  assert.equal(badGrade.status, 400);

  const okGrade = await fetch(`${baseUrl}/api/admin/grades`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ student_code: 'HS001', semester: 'HK1', subject_name: 'Toán học', tx_score: 8.5, midterm_score: 9.0, final_score: 9.2 }),
  });
  assert.equal(okGrade.status, 200);
});

test('4. Plain HTML pages, view counter, responsive CSS, popup cookie and no _cva/EJS/UI libs', async () => {
  const v0 = await getTotalViews();
  const homeHtml = await (await fetch(`${baseUrl}/`)).text();
  assert.equal(await getTotalViews(), v0 + 1);

  const aboutHtml = await (await fetch(`${baseUrl}/about`)).text();
  assert.equal(await getTotalViews(), v0 + 2);

  // Static files, API & 302 do not increment views
  await fetch(`${baseUrl}/style.css`);
  await fetch(`${baseUrl}/common.js`);
  await fetch(`${baseUrl}/api/info`);
  assert.equal((await fetch(`${baseUrl}/admin`, { redirect: 'manual' })).status, 302);
  assert.equal(await getTotalViews(), v0 + 2);

  const hs1 = await loginAs('HS001', '123456');
  const admin = await loginAs('admin', 'Admin@123');
  const stHtml = await (await fetch(`${baseUrl}/student/HS001`, { headers: { Cookie: hs1.cookie } })).text();
  const admHtml = await (await fetch(`${baseUrl}/admin`, { headers: { Cookie: admin.cookie } })).text();
  assert.equal((await fetch(`${baseUrl}/student/HS002`, { headers: { Cookie: hs1.cookie } })).status, 403);
  assert.equal((await fetch(`${baseUrl}/admin`, { headers: { Cookie: hs1.cookie } })).status, 403);

  for (const html of [homeHtml, aboutHtml, stHtml, admHtml]) {
    assert.doesNotMatch(html, /<%|Chu Văn An|_cva|aria-|\srole=|<svg|<article|<aside|bootstrap|tailwind|jquery/i);
  }

  const envTxt = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
  assert.doesNotMatch(envTxt, /_cva/i);

  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'style.css'), 'utf8');
  assert.match(css, /@media\s*\(\s*max-width:\s*1200px\s*\)/);
  assert.match(css, /@media\s*\(\s*max-width:\s*800px\s*\)/);

  const commonJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'common.js'), 'utf8');
  assert.match(commonJs, /POPUP_DELAY_MS\s*=\s*60000/);
  assert.match(commonJs, /hide_promo_popup=true/);
});
