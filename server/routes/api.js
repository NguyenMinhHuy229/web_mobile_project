const express = require('express');
const { pool, FIXED_SUBJECTS, calcSubjectAvg, classifyAverage } = require('../db');
const {
  verifyPassword,
  signToken,
  requireAuth,
  requireStudentAccess,
} = require('../auth');

const router = express.Router();

// =====================================================================
// 1. DANG NHAP / DANG XUAT / THONG TIN PHIEN (Web Session + Mobile JWT)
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

    if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
      return res.status(401).json({ ok: false, message: 'Tên đăng nhập hoặc mật khẩu không đúng.' });
    }

    const user = {
      id: rows[0].id,
      username: rows[0].username,
      full_name: rows[0].full_name,
      role: rows[0].role,
      student_code: rows[0].student_code || null,
    };

    // Luu Session cho trinh duyet Web va tao JWT cho Mobile App
    req.session.user = user;
    const token = signToken(user);

    return res.json({ ok: true, token, user });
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
    const freshUser = {
      id: rows[0].id,
      username: rows[0].username,
      full_name: rows[0].full_name,
      role: rows[0].role,
      student_code: rows[0].student_code || null,
    };
    if (req.session && req.session.user) {
      req.session.user = freshUser;
    }
    return res.json({ ok: true, user: freshUser });
  } catch {
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi kiểm tra phiên.' });
  }
});

// =====================================================================
// 2. CONG KHAI: THONG TIN TRANG & GUI Y KIEN LIEN HE
// =====================================================================

router.get('/info', async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT info_key, info_value FROM site_info WHERE info_key IN ('home_intro', 'about_intro', 'contact_info')"
    );
    const info = { home_intro: '', about_intro: '', contact_info: '' };
    for (const r of rows) {
      info[r.info_key] = r.info_value;
    }
    return res.json({ ok: true, info, subjects: FIXED_SUBJECTS });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Không thể tải thông tin nhà trường.' });
  }
});

router.post('/contacts', async (req, res) => {
  const sender_name = String(req.body.sender_name || '').trim();
  const email = String(req.body.email || '').trim();
  const message = String(req.body.message || '').trim();

  if (!sender_name || !email || !message) {
    return res.status(400).json({ ok: false, message: 'Vui lòng điền đầy đủ họ tên, email và nội dung liên hệ.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, message: 'Địa chỉ email không hợp lệ.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO contacts (sender_name, email, message) VALUES (?, ?, ?)',
      [sender_name, email, message]
    );
    return res.status(201).json({
      ok: true,
      id: result.insertId,
      message: 'Đã gửi ý kiến liên hệ tới nhà trường thành công!',
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi lưu liên hệ.' });
  }
});

// =====================================================================
// 3. BANG DIEM THEO MA HOC SINH & BINH LUAN CONG KHAI (CO CHONG IDOR)
// =====================================================================

function summarizeSemester(list) {
  if (!list || list.length === 0) return { avg: null, rank: 'Chưa có điểm' };
  const sum = list.reduce((acc, item) => acc + item.avg_score, 0);
  const avg = Number((sum / list.length).toFixed(2));
  return { avg, rank: classifyAverage(avg) };
}

router.get('/students/:code', requireAuth, requireStudentAccess('code'), async (req, res) => {
  const code = String(req.params.code || '').trim();
  try {
    const [students] = await pool.query(
      'SELECT student_code, full_name, class_name, school_year, teacher_note, updated_at FROM students WHERE student_code = ?',
      [code]
    );
    if (students.length === 0) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy học sinh với mã này.' });
    }

    const [gradeRows] = await pool.query(
      'SELECT id, semester, subject_name, tx_score, midterm_score, final_score FROM grades WHERE student_code = ? ORDER BY semester ASC, id ASC',
      [code]
    );

    const grades = { HK1: [], HK2: [] };
    for (const g of gradeRows) {
      const item = {
        id: g.id,
        semester: g.semester,
        subject_name: g.subject_name,
        tx_score: Number(g.tx_score),
        midterm_score: Number(g.midterm_score),
        final_score: Number(g.final_score),
        avg_score: calcSubjectAvg(g.tx_score, g.midterm_score, g.final_score),
      };
      if (grades[g.semester]) grades[g.semester].push(item);
    }

    // Sap xep theo thu tu 8 mon pho thong co dinh
    for (const sem of ['HK1', 'HK2']) {
      grades[sem].sort((a, b) => FIXED_SUBJECTS.indexOf(a.subject_name) - FIXED_SUBJECTS.indexOf(b.subject_name));
    }

    const hk1Summary = summarizeSemester(grades.HK1);
    const hk2Summary = summarizeSemester(grades.HK2);
    let yearSummary = { avg: null, rank: 'Chưa đủ dữ liệu' };
    if (hk1Summary.avg !== null && hk2Summary.avg !== null) {
      // Diem trung binh ca nam theo quy che: (HK1 + HK2 * 2) / 3
      const yearAvg = Number(((hk1Summary.avg + hk2Summary.avg * 2) / 3).toFixed(2));
      yearSummary = { avg: yearAvg, rank: classifyAverage(yearAvg) };
    } else if (hk1Summary.avg !== null) {
      yearSummary = { avg: hk1Summary.avg, rank: hk1Summary.rank };
    } else if (hk2Summary.avg !== null) {
      yearSummary = { avg: hk2Summary.avg, rank: hk2Summary.rank };
    }

    const [comments] = await pool.query(
      'SELECT id, student_code, author_name, author_email, content, rating, created_at FROM comments WHERE student_code = ? ORDER BY created_at DESC, id DESC',
      [code]
    );

    return res.json({
      ok: true,
      student: students[0],
      grades,
      summary: { HK1: hk1Summary, HK2: hk2Summary, year: yearSummary },
      comments,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi tải bảng điểm.' });
  }
});

router.post('/students/:code/comments', requireAuth, requireStudentAccess('code'), async (req, res) => {
  const code = String(req.params.code || '').trim();
  const author_name = String(req.body.author_name || '').trim();
  const author_email = String(req.body.author_email || '').trim();
  const content = String(req.body.content || '').trim();
  const rating = Number(req.body.rating);

  if (!author_name || !author_email || !content) {
    return res.status(400).json({ ok: false, message: 'Vui lòng nhập đầy đủ tên, email và nội dung bình luận.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(author_email)) {
    return res.status(400).json({ ok: false, message: 'Email không đúng định dạng.' });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ ok: false, message: 'Điểm đánh giá phải là số nguyên từ 1 đến 5 sao.' });
  }

  try {
    const [students] = await pool.query('SELECT student_code FROM students WHERE student_code = ?', [code]);
    if (students.length === 0) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy mã học sinh.' });
    }

    const [result] = await pool.query(
      'INSERT INTO comments (student_code, author_name, author_email, content, rating) VALUES (?, ?, ?, ?, ?)',
      [code, author_name, author_email, content, rating]
    );

    const [[created]] = await pool.query(
      'SELECT id, student_code, author_name, author_email, content, rating, created_at FROM comments WHERE id = ?',
      [result.insertId]
    );

    return res.status(201).json({
      ok: true,
      comment: created,
      message: 'Đã gửi bình luận và đánh giá thành công!',
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi lưu bình luận.' });
  }
});

module.exports = router;
