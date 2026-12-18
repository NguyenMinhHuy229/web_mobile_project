// Toan bo REST API (/api/*) dung chung cho ca Website va Mobile App
const express = require('express');
const { pool, FIXED_SUBJECTS, calcSubjectAvg, classifyAverage } = require('../db');
const { hashPassword, signToken, requireAuth, requireAdmin, requireStudentAccess } = require('../auth');

const router = express.Router();

// Tinh diem trung binh va xep loai cua 1 hoc ky
function calcSemesterSummary(list) {
  if (list.length === 0) return { avg: null, rank: 'Chưa có điểm' };
  let sum = 0;
  for (let i = 0; i < list.length; i++) {
    sum += list[i].avg_score;
  }
  const avg = Number((sum / list.length).toFixed(2));
  return { avg: avg, rank: classifyAverage(avg) };
}

// 1. DANG NHAP / DANG XUAT / KIEM TRA PHIEN
router.post('/login', async (req, res) => {
  const body = req.body || {};
  const username = String(body.username || '').trim();
  const password = String(body.password || '');

  if (!username || !password) {
    return res.status(400).json({ ok: false, message: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu.' });
  }

  const hash = hashPassword(password);
  const [rows] = await pool.query(
    'SELECT id, username, full_name, role, student_code FROM users WHERE username = ? AND password_hash = ?',
    [username, hash]
  );

  if (rows.length === 0) {
    return res.status(401).json({ ok: false, message: 'Sai tên đăng nhập hoặc mật khẩu.' });
  }

  const user = rows[0];
  req.session.user = user;
  const token = signToken(user);
  res.json({ ok: true, token: token, user: user });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ ok: true });
  });
});

router.get('/me', (req, res) => {
  res.json({ ok: true, user: req.user || null });
});

// 2. CONG KHAI: THONG TIN TRANG & FORM LIEN HE
router.get('/info', async (req, res) => {
  const [rows] = await pool.query('SELECT info_key, info_value FROM site_info');
  const info = { home_intro: '', about_intro: '', contact_info: '' };
  for (let i = 0; i < rows.length; i++) {
    info[rows[i].info_key] = rows[i].info_value;
  }
  res.json({ ok: true, info: info, subjects: FIXED_SUBJECTS });
});

router.post('/contacts', async (req, res) => {
  const body = req.body || {};
  const name = String(body.sender_name || '').trim();
  const email = String(body.email || '').trim();
  const message = String(body.message || '').trim();

  if (!name || !email || !message || !email.includes('@')) {
    return res.status(400).json({ ok: false, message: 'Vui lòng nhập đầy đủ họ tên, email hợp lệ và nội dung.' });
  }

  const [result] = await pool.query(
    'INSERT INTO contacts (sender_name, email, message) VALUES (?, ?, ?)',
    [name, email, message]
  );
  res.status(201).json({ ok: true, id: result.insertId, message: 'Đã gửi ý kiến liên hệ thành công!' });
});

// 3. BANG DIEM THEO MA HOC SINH & BINH LUAN CONG KHAI
router.get('/students/:code', requireAuth, requireStudentAccess, async (req, res) => {
  const code = req.params.code;
  const [students] = await pool.query('SELECT * FROM students WHERE student_code = ?', [code]);
  if (students.length === 0) {
    return res.status(404).json({ ok: false, message: 'Không tìm thấy học sinh.' });
  }

  const [gradeRows] = await pool.query('SELECT * FROM grades WHERE student_code = ?', [code]);
  const grades = { HK1: [], HK2: [] };

  for (let i = 0; i < gradeRows.length; i++) {
    const g = gradeRows[i];
    grades[g.semester].push({
      id: g.id,
      subject_name: g.subject_name,
      tx_score: Number(g.tx_score),
      midterm_score: Number(g.midterm_score),
      final_score: Number(g.final_score),
      avg_score: calcSubjectAvg(g.tx_score, g.midterm_score, g.final_score),
    });
  }

  const [comments] = await pool.query(
    'SELECT * FROM comments WHERE student_code = ? ORDER BY id DESC',
    [code]
  );

  res.json({
    ok: true,
    student: students[0],
    grades: grades,
    summary: { HK1: calcSemesterSummary(grades.HK1), HK2: calcSemesterSummary(grades.HK2) },
    comments: comments,
  });
});

// Chi tai khoan hoc sinh (user) moi gui binh luan & danh gia
router.post('/students/:code/comments', requireAuth, requireStudentAccess, async (req, res) => {
  if (req.user.role !== 'user') {
    return res.status(403).json({ ok: false, message: 'Quản trị viên không gửi đánh giá bảng điểm.' });
  }

  const body = req.body || {};
  const name = String(body.author_name || '').trim();
  const email = String(body.author_email || '').trim();
  const content = String(body.content || '').trim();
  const rating = Number(body.rating);

  if (!name || !email || !content || !email.includes('@')) {
    return res.status(400).json({ ok: false, message: 'Vui lòng nhập đầy đủ tên, email hợp lệ và nội dung.' });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ ok: false, message: 'Điểm đánh giá phải từ 1 đến 5 sao.' });
  }

  const [result] = await pool.query(
    'INSERT INTO comments (student_code, author_name, author_email, content, rating) VALUES (?, ?, ?, ?, ?)',
    [req.params.code, name, email, content, rating]
  );
  const [rows] = await pool.query('SELECT * FROM comments WHERE id = ?', [result.insertId]);
  res.status(201).json({ ok: true, comment: rows[0], message: 'Đã gửi bình luận và đánh giá!' });
});

// 4. API QUAN TRI (CHI ADMIN)
router.get('/admin/overview', requireAuth, requireAdmin, async (req, res) => {
  const [stats] = await pool.query('SELECT total_views FROM site_stats WHERE id = 1');
  const [students] = await pool.query('SELECT * FROM students ORDER BY student_code');
  const [comments] = await pool.query('SELECT * FROM comments ORDER BY id DESC');
  res.json({
    ok: true,
    total_views: stats[0].total_views,
    students: students,
    comments: comments,
  });
});

router.get('/admin/students', requireAuth, requireAdmin, async (req, res) => {
  const [students] = await pool.query('SELECT * FROM students ORDER BY student_code');
  res.json({ ok: true, students: students });
});

router.post('/admin/grades', requireAuth, requireAdmin, async (req, res) => {
  const body = req.body || {};
  const code = String(body.student_code || '').trim();
  const semester = body.semester;
  const subject = body.subject_name;
  const tx = Number(body.tx_score);
  const gk = Number(body.midterm_score);
  const ck = Number(body.final_score);

  if (!code || (semester !== 'HK1' && semester !== 'HK2') || !FIXED_SUBJECTS.includes(subject)) {
    return res.status(400).json({ ok: false, message: 'Thông tin học sinh, học kỳ hoặc môn học không hợp lệ.' });
  }
  if (
    body.tx_score === '' || body.midterm_score === '' || body.final_score === '' ||
    isNaN(tx) || isNaN(gk) || isNaN(ck) ||
    tx < 0 || tx > 10 || gk < 0 || gk > 10 || ck < 0 || ck > 10
  ) {
    return res.status(400).json({ ok: false, message: 'Điểm số phải là số từ 0 đến 10.' });
  }

  await pool.query(
    `INSERT INTO grades (student_code, semester, subject_name, tx_score, midterm_score, final_score)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE tx_score = VALUES(tx_score), midterm_score = VALUES(midterm_score), final_score = VALUES(final_score)`,
    [code, semester, subject, tx, gk, ck]
  );
  res.json({ ok: true, message: 'Đã cập nhật điểm môn ' + subject + ' (' + semester + ') cho ' + code + '.' });
});

router.put('/admin/info', requireAuth, requireAdmin, async (req, res) => {
  const body = req.body || {};
  const keys = ['home_intro', 'about_intro', 'contact_info'];
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (body[key] !== undefined) {
      await pool.query('UPDATE site_info SET info_value = ? WHERE info_key = ?', [String(body[key]).trim(), key]);
    }
  }
  res.json({ ok: true, message: 'Đã cập nhật nội dung các trang!' });
});

router.delete('/admin/comments/:id', requireAuth, requireAdmin, async (req, res) => {
  await pool.query('DELETE FROM comments WHERE id = ?', [req.params.id]);
  res.json({ ok: true, message: 'Đã xóa bình luận.' });
});

module.exports = router;
