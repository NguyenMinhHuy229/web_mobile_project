const test = require('node:test');
const assert = require('node:assert/strict');

const { pool, FIXED_SUBJECTS, calcSubjectAvg, classifyAverage } = require('../db');
const { hashPassword, verifyPassword, signToken, verifyToken } = require('../auth');

test('hashPassword and verifyPassword use random salt and verify correctly', () => {
  const h1 = hashPassword('Admin@123');
  const h2 = hashPassword('Admin@123');
  assert.notEqual(h1, h2);
  assert.ok(h1.includes(':'));
  assert.equal(verifyPassword('Admin@123', h1), true);
  assert.equal(verifyPassword('wrongpass', h1), false);
});

test('calcSubjectAvg and classifyAverage follow TT22 formula (1-2-3 / 6)', () => {
  assert.equal(FIXED_SUBJECTS.length, 8);
  assert.equal(calcSubjectAvg(8, 8.5, 9), 8.67);
  assert.equal(classifyAverage(8.0), 'Tốt');
  assert.equal(classifyAverage(6.5), 'Khá');
  assert.equal(classifyAverage(5.0), 'Đạt');
  assert.equal(classifyAverage(4.99), 'Chưa đạt');
});

test('signToken and verifyToken round-trip user payload', () => {
  const payload = {
    id: 1,
    username: 'HS001',
    full_name: 'Nguyễn Minh Anh',
    role: 'user',
    student_code: 'HS001',
  };
  const token = signToken(payload);
  const decoded = verifyToken(token);
  assert.equal(decoded.username, 'HS001');
  assert.equal(decoded.role, 'user');
  assert.equal(decoded.student_code, 'HS001');
  assert.equal(verifyToken('invalid.jwt.token'), null);
});

test('MySQL has all 6 tables, seeded data, and cascade deletes student -> users/grades/comments', async () => {
  const [tables] = await pool.query('SHOW TABLES');
  const names = tables.map((r) => Object.values(r)[0]).sort();
  assert.deepEqual(names, ['comments', 'contacts', 'grades', 'site_info', 'students', 'users']);

  const [admins] = await pool.query("SELECT * FROM users WHERE role = 'admin'");
  assert.ok(admins.length >= 1);
  assert.equal(verifyPassword('Admin@123', admins[0].password_hash), true);

  const [students] = await pool.query("SELECT student_code FROM students WHERE student_code IN ('HS001','HS002','HS003')");
  assert.equal(students.length, 3);

  const [hs1Grades] = await pool.query("SELECT semester, subject_name FROM grades WHERE student_code = 'HS001'");
  assert.equal(hs1Grades.length, 16);

  // Kiem tra ON DELETE CASCADE cho hoc sinh tam
  const tempCode = 'HSTEST_CASCADE';
  await pool.query('DELETE FROM students WHERE student_code = ?', [tempCode]);
  await pool.query(
    'INSERT INTO students (student_code, full_name, class_name, school_year) VALUES (?, ?, ?, ?)',
    [tempCode, 'Hoc Sinh Test', '10A1', '2026-2027']
  );
  await pool.query(
    'INSERT INTO users (username, password_hash, full_name, role, student_code) VALUES (?, ?, ?, ?, ?)',
    [tempCode, hashPassword('123456'), 'Hoc Sinh Test', 'user', tempCode]
  );
  await pool.query(
    'INSERT INTO grades (student_code, semester, subject_name, tx_score, midterm_score, final_score) VALUES (?, ?, ?, ?, ?, ?)',
    [tempCode, 'HK1', 'Toán học', 8, 8, 8]
  );
  await pool.query(
    'INSERT INTO comments (student_code, author_name, author_email, content, rating) VALUES (?, ?, ?, ?, ?)',
    [tempCode, 'Test', 't@example.com', 'Noi dung test', 5]
  );

  await pool.query('DELETE FROM students WHERE student_code = ?', [tempCode]);
  const [[uCnt]] = await pool.query('SELECT COUNT(*) AS c FROM users WHERE student_code = ?', [tempCode]);
  const [[gCnt]] = await pool.query('SELECT COUNT(*) AS c FROM grades WHERE student_code = ?', [tempCode]);
  const [[cCnt]] = await pool.query('SELECT COUNT(*) AS c FROM comments WHERE student_code = ?', [tempCode]);
  assert.equal(uCnt.c, 0);
  assert.equal(gCnt.c, 0);
  assert.equal(cCnt.c, 0);
});

test.after(async () => {
  await pool.end();
});
