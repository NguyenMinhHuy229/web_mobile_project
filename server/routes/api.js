const express = require('express');
const { pool, FIXED_SUBJECTS, calcSubjectAvg, classifyAverage } = require('../db');
const {
  verifyPassword,
  signToken,
  requireAuth,
  requireAdmin,
  requireStudentAccess,
} = require('../auth');

const router = express.Router();

function isValidScore(v) {
  if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'object') return false;
  if (typeof v === 'string' && v.trim() === '') return false;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 10;
}

function summarize(list) {
  if (!list.length) return { avg: null, rank: 'Chưa có điểm' };
  const avg = Number((list.reduce((s, x) => s + x.avg_score, 0) / list.length).toFixed(2));
  return { avg, rank: classifyAverage(avg) };
}

// =====================================================================
// 1. DANG NHAP / DANG XUAT / KIEM TRA PHIEN
// =====================================================================

router.post('/login', async (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  if (!username || !password) {
    return res.status(400).json({ ok: false, message: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, username, password_hash, full_name, role, student_code FROM users WHERE username = ?',
      [username]
    );
    if (!rows.length || !verifyPassword(password, rows[0].password_hash)) {
      return res.status(401).json({ ok: false, message: 'Sai tên đăng nhập hoặc mật khẩu.' });
    }

    const user = {
      id: rows[0].id,
      username: rows[0].username,
      full_name: rows[0].full_name,
      role: rows[0].role,
      student_code: rows[0].student_code || null,
    };
    req.session.user = user;
    return res.json({ ok: true, token: signToken(user), user });
  } catch {
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi đăng nhập.' });
  }
});

router.post('/logout', (req, res) => {
  if (!req.session) return res.json({ ok: true });
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    return res.json({ ok: true });
  });
});

router.get('/me', async (req, res) => {
  if (!req.user) return res.json({ ok: true, user: null });
  try {
    const [rows] = await pool.query(
      'SELECT id, username, full_name, role, student_code FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!rows.length) {
      if (req.session) req.session.user = null;
      return res.json({ ok: true, user: null });
    }
    const user = rows[0];
    if (req.session && req.session.user) req.session.user = user;
    return res.json({ ok: true, user });
  } catch {
    return res.status(500).json({ ok: false, message: 'Lỗi kiểm tra phiên đăng nhập.' });
  }
});

// =====================================================================
// 2. CONG KHAI: THONG TIN TRANG & FORM LIEN HE
// =====================================================================

router.get('/info', async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT info_key, info_value FROM site_info WHERE info_key IN ('home_intro', 'about_intro', 'contact_info')"
    );
    const info = { home_intro: '', about_intro: '', contact_info: '' };
    for (const r of rows) info[r.info_key] = r.info_value;
    return res.json({ ok: true, info, subjects: FIXED_SUBJECTS });
  } catch {
    return res.status(500).json({ ok: false, message: 'Không tải được thông tin trang.' });
  }
});

router.post('/contacts', async (req, res) => {
  const sender_name = String(req.body.sender_name || '').trim();
  const email = String(req.body.email || '').trim();
  const message = String(req.body.message || '').trim();
  if (!sender_name || !email || !message) {
    return res.status(400).json({ ok: false, message: 'Vui lòng điền đầy đủ họ tên, email và nội dung.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, message: 'Email không hợp lệ.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO contacts (sender_name, email, message) VALUES (?, ?, ?)',
      [sender_name, email, message]
    );
    return res.status(201).json({ ok: true, id: result.insertId, message: 'Đã gửi ý kiến liên hệ thành công!' });
  } catch {
    return res.status(500).json({ ok: false, message: 'Lỗi lưu ý kiến liên hệ.' });
  }
});

// =====================================================================
// 3. BANG DIEM THEO MA HOC SINH & BINH LUAN CONG KHAI
// =====================================================================

router.get('/students/:code', requireAuth, requireStudentAccess, async (req, res) => {
  const code = String(req.params.code || '').trim();
  try {
    const [students] = await pool.query('SELECT * FROM students WHERE student_code = ?', [code]);
    if (!students.length) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy học sinh.' });
    }

    const [gradeRows] = await pool.query(
      'SELECT id, semester, subject_name, tx_score, midterm_score, final_score FROM grades WHERE student_code = ?',
      [code]
    );
    const grades = { HK1: [], HK2: [] };
    for (const g of gradeRows) {
      grades[g.semester].push({
        id: g.id,
        semester: g.semester,
        subject_name: g.subject_name,
        tx_score: Number(g.tx_score),
        midterm_score: Number(g.midterm_score),
        final_score: Number(g.final_score),
        avg_score: calcSubjectAvg(g.tx_score, g.midterm_score, g.final_score),
      });
    }
    for (const sem of ['HK1', 'HK2']) {
      grades[sem].sort((a, b) => FIXED_SUBJECTS.indexOf(a.subject_name) - FIXED_SUBJECTS.indexOf(b.subject_name));
    }

    const [comments] = await pool.query(
      'SELECT id, student_code, author_name, author_email, content, rating, created_at FROM comments WHERE student_code = ? ORDER BY id DESC',
      [code]
    );

    return res.json({
      ok: true,
      student: students[0],
      grades,
      summary: { HK1: summarize(grades.HK1), HK2: summarize(grades.HK2) },
      comments,
    });
  } catch {
    return res.status(500).json({ ok: false, message: 'Lỗi tải bảng điểm.' });
  }
});

// Chi tai khoan hoc sinh (user) moi gui binh luan & danh gia tren bang diem cua minh
router.post('/students/:code/comments', requireAuth, requireStudentAccess, async (req, res) => {
  if (req.user.role !== 'user') {
    return res.status(403).json({ ok: false, message: 'Quản trị viên không gửi đánh giá bảng điểm.' });
  }

  const code = String(req.params.code || '').trim();
  const author_name = String(req.body.author_name || '').trim();
  const author_email = String(req.body.author_email || '').trim();
  const content = String(req.body.content || '').trim();
  const rating = Number(req.body.rating);

  if (!author_name || !author_email || !content) {
    return res.status(400).json({ ok: false, message: 'Vui lòng nhập đầy đủ tên, email và nội dung.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(author_email)) {
    return res.status(400).json({ ok: false, message: 'Email không hợp lệ.' });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ ok: false, message: 'Điểm đánh giá phải từ 1 đến 5 sao.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO comments (student_code, author_name, author_email, content, rating) VALUES (?, ?, ?, ?, ?)',
      [code, author_name, author_email, content, rating]
    );
    const [[comment]] = await pool.query('SELECT * FROM comments WHERE id = ?', [result.insertId]);
    return res.status(201).json({ ok: true, comment, message: 'Đã gửi bình luận và đánh giá!' });
  } catch {
    return res.status(500).json({ ok: false, message: 'Lỗi lưu bình luận.' });
  }
});

// =====================================================================
// 4. API QUAN TRI (CHI ADMIN: TONG VIEW, CAP NHAT DIEM & NOI DUNG, XOA BINH LUAN)
// =====================================================================

router.get('/admin/overview', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [[v]] = await pool.query("SELECT info_value FROM site_info WHERE info_key = 'total_views'");
    const [students] = await pool.query('SELECT student_code, full_name, class_name FROM students ORDER BY student_code');
    const [comments] = await pool.query('SELECT * FROM comments ORDER BY id DESC');
    return res.json({
      ok: true,
      total_views: Number(v ? v.info_value : 0),
      students,
      comments,
    });
  } catch {
    return res.status(500).json({ ok: false, message: 'Lỗi tải dữ liệu quản trị.' });
  }
});

router.get('/admin/students', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [students] = await pool.query('SELECT student_code, full_name, class_name, school_year FROM students ORDER BY student_code');
    return res.json({ ok: true, students });
  } catch {
    return res.status(500).json({ ok: false, message: 'Lỗi tải danh sách học sinh.' });
  }
});

router.post('/admin/grades', requireAuth, requireAdmin, async (req, res) => {
  const student_code = String(req.body.student_code || '').trim();
  const semester = String(req.body.semester || '').trim();
  const subject_name = String(req.body.subject_name || '').trim();
  const { tx_score, midterm_score, final_score } = req.body;

  if (!student_code || !['HK1', 'HK2'].includes(semester)) {
    return res.status(400).json({ ok: false, message: 'Mã học sinh hoặc học kỳ không hợp lệ.' });
  }
  if (!FIXED_SUBJECTS.includes(subject_name)) {
    return res.status(400).json({ ok: false, message: 'Môn học không nằm trong 8 môn cố định.' });
  }
  if (!isValidScore(tx_score) || !isValidScore(midterm_score) || !isValidScore(final_score)) {
    return res.status(400).json({ ok: false, message: 'Điểm số phải là số từ 0 đến 10.' });
  }

  try {
    const [st] = await pool.query('SELECT student_code FROM students WHERE student_code = ?', [student_code]);
    if (!st.length) return res.status(404).json({ ok: false, message: 'Không tìm thấy học sinh.' });

    await pool.query(
      `INSERT INTO grades (student_code, semester, subject_name, tx_score, midterm_score, final_score)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         tx_score = VALUES(tx_score),
         midterm_score = VALUES(midterm_score),
         final_score = VALUES(final_score)`,
      [student_code, semester, subject_name, Number(tx_score), Number(midterm_score), Number(final_score)]
    );
    return res.json({
      ok: true,
      avg_score: calcSubjectAvg(tx_score, midterm_score, final_score),
      message: `Đã cập nhật điểm môn ${subject_name} (${semester}) cho ${student_code}.`,
    });
  } catch {
    return res.status(500).json({ ok: false, message: 'Lỗi lưu điểm.' });
  }
});

router.put('/admin/info', requireAuth, requireAdmin, async (req, res) => {
  const keys = ['home_intro', 'about_intro', 'contact_info'];
  const updates = keys.filter((k) => req.body[k] !== undefined).map((k) => [k, String(req.body[k]).trim()]);
  if (!updates.length) {
    return res.status(400).json({ ok: false, message: 'Không có nội dung cần cập nhật.' });
  }
  try {
    for (const [k, v] of updates) {
      await pool.query(
        'INSERT INTO site_info (info_key, info_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE info_value = VALUES(info_value)',
        [k, v]
      );
    }
    return res.json({ ok: true, message: 'Đã cập nhật nội dung các trang!' });
  } catch {
    return res.status(500).json({ ok: false, message: 'Lỗi cập nhật nội dung.' });
  }
});

router.delete('/admin/comments/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ ok: false, message: 'Mã bình luận không hợp lệ.' });
  try {
    const [result] = await pool.query('DELETE FROM comments WHERE id = ?', [id]);
    if (!result.affectedRows) return res.status(404).json({ ok: false, message: 'Không tìm thấy bình luận.' });
    return res.json({ ok: true, message: 'Đã xóa bình luận.' });
  } catch {
    return res.status(500).json({ ok: false, message: 'Lỗi xóa bình luận.' });
  }
});

module.exports = router;
