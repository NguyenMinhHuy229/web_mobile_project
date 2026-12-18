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

// Kiem tra diem nhap vao co phai so hop le tu 0 den 10 khong
function isValidScore(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === 'boolean' || typeof value === 'object') return false;
  if (typeof value === 'string' && value.trim() === '') return false;

  const num = Number(value);
  if (Number.isNaN(num) || !Number.isFinite(num)) return false;
  if (num < 0 || num > 10) return false;
  return true;
}

// Tinh diem trung binh va xep loai cua 1 hoc ky
function summarizeSemester(gradeList) {
  if (gradeList.length === 0) {
    return { avg: null, rank: 'Chưa có điểm' };
  }

  let total = 0;
  for (let i = 0; i < gradeList.length; i++) {
    total = total + gradeList[i].avg_score;
  }

  const avg = Number((total / gradeList.length).toFixed(2));
  const rank = classifyAverage(avg);
  return { avg: avg, rank: rank };
}

// =====================================================================
// 1. DANG NHAP / DANG XUAT / KIEM TRA PHIEN
// =====================================================================

router.post('/login', async (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');

  if (username === '' || password === '') {
    return res.status(400).json({ ok: false, message: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, username, password_hash, full_name, role, student_code FROM users WHERE username = ?',
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({ ok: false, message: 'Sai tên đăng nhập hoặc mật khẩu.' });
    }

    const found = rows[0];
    const isMatch = verifyPassword(password, found.password_hash);
    if (!isMatch) {
      return res.status(401).json({ ok: false, message: 'Sai tên đăng nhập hoặc mật khẩu.' });
    }

    const user = {
      id: found.id,
      username: found.username,
      full_name: found.full_name,
      role: found.role,
      student_code: found.student_code || null,
    };

    // Luu Session cho Web va tao JWT cho Mobile App
    req.session.user = user;
    const token = signToken(user);

    return res.json({ ok: true, token: token, user: user });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi đăng nhập.' });
  }
});

router.post('/logout', (req, res) => {
  if (!req.session) {
    return res.json({ ok: true });
  }
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    return res.json({ ok: true });
  });
});

router.get('/me', async (req, res) => {
  if (!req.user) {
    return res.json({ ok: true, user: null });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, username, full_name, role, student_code FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) {
      if (req.session) req.session.user = null;
      return res.json({ ok: true, user: null });
    }

    const user = rows[0];
    if (req.session && req.session.user) {
      req.session.user = user;
    }
    return res.json({ ok: true, user: user });
  } catch (err) {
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
    for (let i = 0; i < rows.length; i++) {
      info[rows[i].info_key] = rows[i].info_value;
    }
    return res.json({ ok: true, info: info, subjects: FIXED_SUBJECTS });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Không tải được thông tin trang.' });
  }
});

router.post('/contacts', async (req, res) => {
  const senderName = String(req.body.sender_name || '').trim();
  const email = String(req.body.email || '').trim();
  const message = String(req.body.message || '').trim();

  if (senderName === '' || email === '' || message === '') {
    return res.status(400).json({ ok: false, message: 'Vui lòng điền đầy đủ họ tên, email và nội dung.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, message: 'Email không hợp lệ.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO contacts (sender_name, email, message) VALUES (?, ?, ?)',
      [senderName, email, message]
    );
    return res.status(201).json({
      ok: true,
      id: result.insertId,
      message: 'Đã gửi ý kiến liên hệ thành công!',
    });
  } catch (err) {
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
    if (students.length === 0) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy học sinh.' });
    }

    const [gradeRows] = await pool.query(
      'SELECT id, semester, subject_name, tx_score, midterm_score, final_score FROM grades WHERE student_code = ?',
      [code]
    );

    const grades = { HK1: [], HK2: [] };
    for (let i = 0; i < gradeRows.length; i++) {
      const g = gradeRows[i];
      const item = {
        id: g.id,
        semester: g.semester,
        subject_name: g.subject_name,
        tx_score: Number(g.tx_score),
        midterm_score: Number(g.midterm_score),
        final_score: Number(g.final_score),
        avg_score: calcSubjectAvg(g.tx_score, g.midterm_score, g.final_score),
      };
      grades[g.semester].push(item);
    }

    // Sap xep theo thu tu 8 mon pho thong co dinh
    grades.HK1.sort((a, b) => FIXED_SUBJECTS.indexOf(a.subject_name) - FIXED_SUBJECTS.indexOf(b.subject_name));
    grades.HK2.sort((a, b) => FIXED_SUBJECTS.indexOf(a.subject_name) - FIXED_SUBJECTS.indexOf(b.subject_name));

    const [comments] = await pool.query(
      'SELECT id, student_code, author_name, author_email, content, rating, created_at FROM comments WHERE student_code = ? ORDER BY id DESC',
      [code]
    );

    return res.json({
      ok: true,
      student: students[0],
      grades: grades,
      summary: {
        HK1: summarizeSemester(grades.HK1),
        HK2: summarizeSemester(grades.HK2),
      },
      comments: comments,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi tải bảng điểm.' });
  }
});

// Chi tai khoan hoc sinh (user) moi gui binh luan & danh gia tren bang diem cua minh
router.post('/students/:code/comments', requireAuth, requireStudentAccess, async (req, res) => {
  if (req.user.role !== 'user') {
    return res.status(403).json({ ok: false, message: 'Quản trị viên không gửi đánh giá bảng điểm.' });
  }

  const code = String(req.params.code || '').trim();
  const authorName = String(req.body.author_name || '').trim();
  const authorEmail = String(req.body.author_email || '').trim();
  const content = String(req.body.content || '').trim();
  const rating = Number(req.body.rating);

  if (authorName === '' || authorEmail === '' || content === '') {
    return res.status(400).json({ ok: false, message: 'Vui lòng nhập đầy đủ tên, email và nội dung.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authorEmail)) {
    return res.status(400).json({ ok: false, message: 'Email không hợp lệ.' });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ ok: false, message: 'Điểm đánh giá phải từ 1 đến 5 sao.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO comments (student_code, author_name, author_email, content, rating) VALUES (?, ?, ?, ?, ?)',
      [code, authorName, authorEmail, content, rating]
    );
    const [rows] = await pool.query('SELECT * FROM comments WHERE id = ?', [result.insertId]);
    return res.status(201).json({
      ok: true,
      comment: rows[0],
      message: 'Đã gửi bình luận và đánh giá!',
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi lưu bình luận.' });
  }
});

// =====================================================================
// 4. API QUAN TRI (CHI ADMIN: TONG VIEW, SUA DIEM, SUA NOI DUNG, XOA BINH LUAN)
// =====================================================================

router.get('/admin/overview', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [viewRows] = await pool.query("SELECT info_value FROM site_info WHERE info_key = 'total_views'");
    const [students] = await pool.query('SELECT student_code, full_name, class_name FROM students ORDER BY student_code');
    const [comments] = await pool.query('SELECT * FROM comments ORDER BY id DESC');

    let totalViews = 0;
    if (viewRows.length > 0) {
      totalViews = Number(viewRows[0].info_value);
    }

    return res.json({
      ok: true,
      total_views: totalViews,
      students: students,
      comments: comments,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi tải dữ liệu quản trị.' });
  }
});

router.get('/admin/students', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [students] = await pool.query(
      'SELECT student_code, full_name, class_name, school_year FROM students ORDER BY student_code'
    );
    return res.json({ ok: true, students: students });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi tải danh sách học sinh.' });
  }
});

router.post('/admin/grades', requireAuth, requireAdmin, async (req, res) => {
  const studentCode = String(req.body.student_code || '').trim();
  const semester = String(req.body.semester || '').trim();
  const subjectName = String(req.body.subject_name || '').trim();
  const txScore = req.body.tx_score;
  const midtermScore = req.body.midterm_score;
  const finalScore = req.body.final_score;

  if (studentCode === '' || (semester !== 'HK1' && semester !== 'HK2')) {
    return res.status(400).json({ ok: false, message: 'Mã học sinh hoặc học kỳ không hợp lệ.' });
  }
  if (!FIXED_SUBJECTS.includes(subjectName)) {
    return res.status(400).json({ ok: false, message: 'Môn học không nằm trong 8 môn cố định.' });
  }
  if (!isValidScore(txScore) || !isValidScore(midtermScore) || !isValidScore(finalScore)) {
    return res.status(400).json({ ok: false, message: 'Điểm số phải là số từ 0 đến 10.' });
  }

  try {
    const [found] = await pool.query('SELECT student_code FROM students WHERE student_code = ?', [studentCode]);
    if (found.length === 0) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy học sinh.' });
    }

    await pool.query(
      `INSERT INTO grades (student_code, semester, subject_name, tx_score, midterm_score, final_score)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         tx_score = VALUES(tx_score),
         midterm_score = VALUES(midterm_score),
         final_score = VALUES(final_score)`,
      [studentCode, semester, subjectName, Number(txScore), Number(midtermScore), Number(finalScore)]
    );

    const avg = calcSubjectAvg(txScore, midtermScore, finalScore);
    return res.json({
      ok: true,
      avg_score: avg,
      message: 'Đã cập nhật điểm môn ' + subjectName + ' (' + semester + ') cho ' + studentCode + '.',
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi lưu điểm.' });
  }
});

router.put('/admin/info', requireAuth, requireAdmin, async (req, res) => {
  const allowedKeys = ['home_intro', 'about_intro', 'contact_info'];
  let updatedCount = 0;

  try {
    for (let i = 0; i < allowedKeys.length; i++) {
      const key = allowedKeys[i];
      if (req.body[key] !== undefined) {
        const value = String(req.body[key]).trim();
        await pool.query(
          'INSERT INTO site_info (info_key, info_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE info_value = VALUES(info_value)',
          [key, value]
        );
        updatedCount = updatedCount + 1;
      }
    }

    if (updatedCount === 0) {
      return res.status(400).json({ ok: false, message: 'Không có nội dung cần cập nhật.' });
    }
    return res.json({ ok: true, message: 'Đã cập nhật nội dung các trang!' });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi cập nhật nội dung.' });
  }
});

router.delete('/admin/comments/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ ok: false, message: 'Mã bình luận không hợp lệ.' });
  }

  try {
    const [result] = await pool.query('DELETE FROM comments WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy bình luận.' });
    }
    return res.json({ ok: true, message: 'Đã xóa bình luận.' });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi xóa bình luận.' });
  }
});

module.exports = router;
