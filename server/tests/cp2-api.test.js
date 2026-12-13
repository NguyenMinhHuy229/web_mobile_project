const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { app } = require('../server');
const { pool } = require('../db');

let server;
let baseUrl;

function extractCookie(res) {
  const raw = res.headers.get('set-cookie');
  if (!raw) return '';
  return raw.split(';')[0];
}

async function loginAs(username, password) {
  const res = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  return { status: res.status, data, cookie: extractCookie(res) };
}

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  await pool.query("DELETE FROM students WHERE student_code = 'HS999'");
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

test('Auth: login admin/user succeeds, wrong password returns 401, logout clears session', async () => {
  const bad = await loginAs('admin', 'wrong');
  assert.equal(bad.status, 401);

  const ok = await loginAs('HS001', '123456');
  assert.equal(ok.status, 200);
  assert.equal(ok.data.ok, true);
  assert.ok(ok.data.token);
  assert.equal(ok.data.user.role, 'user');
  assert.ok(ok.cookie);

  const meRes = await fetch(`${baseUrl}/api/me`, { headers: { Cookie: ok.cookie } });
  const meData = await meRes.json();
  assert.equal(meData.user.username, 'HS001');

  const outRes = await fetch(`${baseUrl}/api/logout`, { method: 'POST', headers: { Cookie: ok.cookie } });
  assert.equal(outRes.status, 200);

  const afterOut = await fetch(`${baseUrl}/api/me`, { headers: { Cookie: ok.cookie } });
  const afterData = await afterOut.json();
  assert.equal(afterData.user, null);
});

test('Review Focus #1: IDOR and role escalation blocked for both Session and JWT', async () => {
  const unauth = await fetch(`${baseUrl}/api/students/HS001`);
  assert.equal(unauth.status, 401);

  const student = await loginAs('HS001', '123456');
  assert.equal(student.status, 200);

  // User viewing another student's grade via Session -> 403
  const idorSession = await fetch(`${baseUrl}/api/students/HS002`, {
    headers: { Cookie: student.cookie },
  });
  assert.equal(idorSession.status, 403);

  // User viewing another student's grade via JWT -> 403
  const idorJwt = await fetch(`${baseUrl}/api/students/HS002`, {
    headers: { Authorization: `Bearer ${student.data.token}` },
  });
  assert.equal(idorJwt.status, 403);

  // User commenting on another student -> 403
  const idorComment = await fetch(`${baseUrl}/api/students/HS002/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${student.data.token}`,
    },
    body: JSON.stringify({
      author_name: 'HS001',
      author_email: 'hs001@test.com',
      content: 'Thu xam nhap',
      rating: 4,
    }),
  });
  assert.equal(idorComment.status, 403);

  // User calling admin API -> 403
  const adminByUser = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Authorization: `Bearer ${student.data.token}` },
  });
  assert.equal(adminByUser.status, 403);

  // Admin can view both HS001 and HS002 with distinct data
  const admin = await loginAs('admin', 'Admin@123');
  const s1Res = await fetch(`${baseUrl}/api/students/HS001`, {
    headers: { Authorization: `Bearer ${admin.data.token}` },
  });
  const s2Res = await fetch(`${baseUrl}/api/students/HS002`, {
    headers: { Authorization: `Bearer ${admin.data.token}` },
  });
  assert.equal(s1Res.status, 200);
  assert.equal(s2Res.status, 200);
  const s1 = await s1Res.json();
  const s2 = await s2Res.json();
  assert.notEqual(s1.student.full_name, s2.student.full_name);
  assert.equal(s1.grades.HK1.length, 8);
});

test('Public info, contacts, comments validation and admin moderation work end-to-end', async () => {
  const infoRes = await fetch(`${baseUrl}/api/info`);
  assert.equal(infoRes.status, 200);
  const infoData = await infoRes.json();
  assert.equal(infoData.subjects.length, 8);
  assert.ok(infoData.info.home_intro);

  // Public contact submission
  const contactRes = await fetch(`${baseUrl}/api/contacts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender_name: 'Phu huynh Test',
      email: 'ph@test.com',
      message: 'Xin lich hop phu huynh',
    }),
  });
  assert.equal(contactRes.status, 201);
  const contactData = await contactRes.json();
  assert.ok(contactData.id);

  // Comment validation + creation on own student code
  const student = await loginAs('HS001', '123456');
  const badRating = await fetch(`${baseUrl}/api/students/HS001/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${student.data.token}`,
    },
    body: JSON.stringify({
      author_name: 'Minh Anh',
      author_email: 'a@test.com',
      content: 'Test',
      rating: 6,
    }),
  });
  assert.equal(badRating.status, 400);

  const okComment = await fetch(`${baseUrl}/api/students/HS001/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${student.data.token}`,
    },
    body: JSON.stringify({
      author_name: 'Minh Anh',
      author_email: 'a@test.com',
      content: 'Binh luan kiem thu tu dong',
      rating: 5,
    }),
  });
  assert.equal(okComment.status, 201);
  const commentData = await okComment.json();

  // Admin cleans up created comment & contact
  const admin = await loginAs('admin', 'Admin@123');
  const delComment = await fetch(`${baseUrl}/api/admin/comments/${commentData.comment.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${admin.data.token}` },
  });
  assert.equal(delComment.status, 200);

  const delContact = await fetch(`${baseUrl}/api/admin/contacts/${contactData.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${admin.data.token}` },
  });
  assert.equal(delContact.status, 200);
});

test('Review Focus #3 & #4: Student-User sync, duplicate rollback 409, grade validation & upsert', async () => {
  const admin = await loginAs('admin', 'Admin@123');
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${admin.data.token}`,
  };

  await fetch(`${baseUrl}/api/admin/students/HS999`, { method: 'DELETE', headers });

  // Create student HS999 -> linked user account created with default password 123456
  const createRes = await fetch(`${baseUrl}/api/admin/students`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      student_code: 'HS999',
      full_name: 'Nguyễn Kiểm Thử',
      class_name: '10A9',
      school_year: '2026-2027',
      teacher_note: 'Ghi chu ban dau',
    }),
  });
  assert.equal(createRes.status, 201);

  // Duplicate student_code -> 409
  const dupRes = await fetch(`${baseUrl}/api/admin/students`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      student_code: 'HS999',
      full_name: 'Trung Ma',
      class_name: '10A9',
    }),
  });
  assert.equal(dupRes.status, 409);

  // Newly created student can log in with 123456
  const login999 = await loginAs('HS999', '123456');
  assert.equal(login999.status, 200);
  assert.equal(login999.data.user.full_name, 'Nguyễn Kiểm Thử');

  // Update student full_name syncs to users.full_name
  const updRes = await fetch(`${baseUrl}/api/admin/students/HS999`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      full_name: 'Nguyễn Kiểm Thử Đã Sửa',
      class_name: '10A9',
      school_year: '2026-2027',
      teacher_note: 'Da cap nhat',
    }),
  });
  assert.equal(updRes.status, 200);

  const relogin999 = await loginAs('HS999', '123456');
  assert.equal(relogin999.data.user.full_name, 'Nguyễn Kiểm Thử Đã Sửa');

  // Invalid grade inputs -> 400
  const badScore = await fetch(`${baseUrl}/api/admin/grades`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      student_code: 'HS999',
      semester: 'HK1',
      subject_name: 'Toán học',
      tx_score: 11,
      midterm_score: 8,
      final_score: 8,
    }),
  });
  assert.equal(badScore.status, 400);

  const badSubject = await fetch(`${baseUrl}/api/admin/grades`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      student_code: 'HS999',
      semester: 'HK1',
      subject_name: 'Môn Không Tồn Tại',
      tx_score: 8,
      midterm_score: 8,
      final_score: 8,
    }),
  });
  assert.equal(badSubject.status, 400);

  // Upsert same (student_code, semester, subject_name) twice cleanly
  const g1 = await fetch(`${baseUrl}/api/admin/grades`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      student_code: 'HS999',
      semester: 'HK1',
      subject_name: 'Toán học',
      tx_score: 7,
      midterm_score: 7,
      final_score: 7,
    }),
  });
  assert.equal(g1.status, 200);

  const g2 = await fetch(`${baseUrl}/api/admin/grades`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      student_code: 'HS999',
      semester: 'HK1',
      subject_name: 'Toán học',
      tx_score: 9,
      midterm_score: 9,
      final_score: 9,
    }),
  });
  assert.equal(g2.status, 200);

  const check999 = await fetch(`${baseUrl}/api/students/HS999`, {
    headers: { Authorization: `Bearer ${admin.data.token}` },
  });
  const checkData = await check999.json();
  assert.equal(checkData.grades.HK1.length, 1);
  assert.equal(checkData.grades.HK1[0].avg_score, 9);

  // Delete student HS999 -> cascades cleanly
  const del999 = await fetch(`${baseUrl}/api/admin/students/HS999`, {
    method: 'DELETE',
    headers,
  });
  assert.equal(del999.status, 200);

  const loginDeleted = await loginAs('HS999', '123456');
  assert.equal(loginDeleted.status, 401);
});

test('Review Fix #1, #2, #3: empty-body POST returns 400, isValidScore rejects blank/bool, /api/me refreshes live DB profile', async () => {
  // #1: POST without Content-Type must return 400 JSON (not 500 TypeError)
  const noCtLogin = await fetch(`${baseUrl}/api/login`, { method: 'POST' });
  assert.equal(noCtLogin.status, 400);
  const noCtJson = await noCtLogin.json();
  assert.equal(noCtJson.ok, false);

  const noCtContact = await fetch(`${baseUrl}/api/contacts`, { method: 'POST' });
  assert.equal(noCtContact.status, 400);

  // #2: isValidScore rejects whitespace string, boolean, and empty array
  const admin = await loginAs('admin', 'Admin@123');
  const adminHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${admin.data.token}`,
  };
  const blankScore = await fetch(`${baseUrl}/api/admin/grades`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      student_code: 'HS001',
      semester: 'HK1',
      subject_name: 'Toán học',
      tx_score: '   ',
      midterm_score: 8,
      final_score: 8,
    }),
  });
  assert.equal(blankScore.status, 400);

  const boolScore = await fetch(`${baseUrl}/api/admin/grades`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      student_code: 'HS001',
      semester: 'HK1',
      subject_name: 'Toán học',
      tx_score: false,
      midterm_score: [],
      final_score: 8,
    }),
  });
  assert.equal(boolScore.status, 400);

  // #3: Existing JWT calling GET /api/me reflects admin full_name update immediately and returns null after deletion
  await fetch(`${baseUrl}/api/admin/students/HS999`, { method: 'DELETE', headers: adminHeaders });
  await fetch(`${baseUrl}/api/admin/students`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ student_code: 'HS999', full_name: 'Tên Cũ', class_name: '10A1' }),
  });
  const s999 = await loginAs('HS999', '123456');
  await fetch(`${baseUrl}/api/admin/students/HS999`, {
    method: 'PUT',
    headers: adminHeaders,
    body: JSON.stringify({ full_name: 'Tên Mới Live', class_name: '10A1', school_year: '2026-2027' }),
  });

  const meLiveRes = await fetch(`${baseUrl}/api/me`, {
    headers: { Authorization: `Bearer ${s999.data.token}` },
  });
  const meLive = await meLiveRes.json();
  assert.equal(meLive.user.full_name, 'Tên Mới Live');

  await fetch(`${baseUrl}/api/admin/students/HS999`, { method: 'DELETE', headers: adminHeaders });
  const meAfterDelRes = await fetch(`${baseUrl}/api/me`, {
    headers: { Authorization: `Bearer ${s999.data.token}` },
  });
  const meAfterDel = await meAfterDelRes.json();
  assert.equal(meAfterDel.user, null);
});
