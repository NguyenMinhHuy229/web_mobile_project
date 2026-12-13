const express = require('express');
const { pool, FIXED_SUBJECTS, calcSubjectAvg } = require('../db');
const { hashPassword, requireAuth, requireAdmin } = require('../auth');

const router = express.Router();

// Tat ca cac route quan tri deu bat buoc dang nhap va co role = 'admin'
router.use(requireAuth, requireAdmin);

// =====================================================================
// 1. TONG QUAN DASHBOARD (TONG LUOT VIEW TOAN WEBSITE + SO LIEU)
// =====================================================================

router.get('/overview', async (req, res) => {
  try {
    const [[viewRow]] = await pool.query("SELECT info_value FROM site_info WHERE info_key = 'total_views'");
    const [[sRow]] = await pool.query('SELECT COUNT(*) AS c FROM students');
    const [[cmRow]] = await pool.query('SELECT COUNT(*) AS c FROM comments');
    const [[ctRow]] = await pool.query('SELECT COUNT(*) AS c FROM contacts');

    return res.json({
      ok: true,
      total_views: Number(viewRow ? viewRow.info_value : 0),
      total_students: sRow.c,
      total_comments: cmRow.c,
      total_contacts: ctRow.c,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi tải số liệu tổng quan.' });
  }
});

// =====================================================================
// 2. QUAN LY HOC SINH (THEM / SUA / XOA — DONG BO TU DONG VOI BANG USERS)
// =====================================================================

router.get('/students', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT student_code, full_name, class_name, school_year, teacher_note, updated_at FROM students ORDER BY student_code ASC'
    );
    return res.json({ ok: true, students: rows });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi tải danh sách học sinh.' });
  }
});

router.post('/students', async (req, res) => {
  const student_code = String(req.body.student_code || '').trim().toUpperCase();
  const full_name = String(req.body.full_name || '').trim();
  const class_name = String(req.body.class_name || '').trim();
  const school_year = String(req.body.school_year || '2026-2027').trim();
  const teacher_note = String(req.body.teacher_note || '').trim();
  const rawPassword = String(req.body.password || '123456');

  if (!student_code || !full_name || !class_name) {
    return res.status(400).json({ ok: false, message: 'Vui lòng nhập mã học sinh, họ tên và lớp.' });
  }
  if (!/^[A-Z0-9_-]{3,20}$/.test(student_code)) {
    return res.status(400).json({ ok: false, message: 'Mã học sinh chỉ gồm 3–20 ký tự chữ/số (ví dụ: HS004).' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      'INSERT INTO students (student_code, full_name, class_name, school_year, teacher_note) VALUES (?, ?, ?, ?, ?)',
      [student_code, full_name, class_name, school_year, teacher_note || null]
    );

    // Tu dong tao tai khoan dang nhap user cho hoc sinh moi
    await conn.query(
      'INSERT INTO users (username, password_hash, full_name, role, student_code) VALUES (?, ?, ?, ?, ?)',
      [student_code, hashPassword(rawPassword), full_name, 'user', student_code]
    );

    await conn.commit();
    return res.status(201).json({
      ok: true,
      student: { student_code, full_name, class_name, school_year, teacher_note },
      message: `Đã thêm học sinh ${student_code} và tạo tài khoản đăng nhập tương ứng.`,
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: `Mã học sinh hoặc tài khoản "${student_code}" đã tồn tại.` });
    }
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi thêm học sinh.' });
  } finally {
    conn.release();
  }
});

router.put('/students/:code', async (req, res) => {
  const code = String(req.params.code || '').trim();
  const full_name = String(req.body.full_name || '').trim();
  const class_name = String(req.body.class_name || '').trim();
  const school_year = String(req.body.school_year || '2026-2027').trim();
  const teacher_note = String(req.body.teacher_note || '').trim();

  if (!full_name || !class_name) {
    return res.status(400).json({ ok: false, message: 'Họ tên và lớp không được để trống.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      'UPDATE students SET full_name = ?, class_name = ?, school_year = ?, teacher_note = ? WHERE student_code = ?',
      [full_name, class_name, school_year, teacher_note || null, code]
    );
    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ ok: false, message: 'Không tìm thấy học sinh cần cập nhật.' });
    }

    // Dong bo ho ten sang bang tai khoan users
    await conn.query('UPDATE users SET full_name = ? WHERE student_code = ?', [full_name, code]);

    await conn.commit();
    return res.json({ ok: true, message: 'Đã cập nhật thông tin học sinh thành công.' });
  } catch (err) {
    await conn.rollback();
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi cập nhật học sinh.' });
  } finally {
    conn.release();
  }
});

router.delete('/students/:code', async (req, res) => {
  const code = String(req.params.code || '').trim();
  try {
    const [result] = await pool.query('DELETE FROM students WHERE student_code = ?', [code]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy học sinh cần xóa.' });
    }
    return res.json({ ok: true, message: `Đã xóa học sinh ${code} cùng tài khoản và điểm liên quan.` });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi xóa học sinh.' });
  }
});

// =====================================================================
// 3. NHAP / CAP NHAT / XOA DIEM SO THEO HOC KY VA 8 MON CO DINH
// =====================================================================

function isValidScore(v) {
  if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'object') return false;
  if (typeof v === 'string' && v.trim() === '') return false;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 10;
}

router.post('/grades', async (req, res) => {
  const student_code = String(req.body.student_code || '').trim();
  const semester = String(req.body.semester || '').trim();
  const subject_name = String(req.body.subject_name || '').trim();
  const { tx_score, midterm_score, final_score } = req.body;

  if (!student_code || !['HK1', 'HK2'].includes(semester)) {
    return res.status(400).json({ ok: false, message: 'Mã học sinh hoặc học kỳ (HK1/HK2) không hợp lệ.' });
  }
  if (!FIXED_SUBJECTS.includes(subject_name)) {
    return res.status(400).json({ ok: false, message: 'Môn học phải nằm trong danh sách 8 môn phổ thông cố định.' });
  }
  if (!isValidScore(tx_score) || !isValidScore(midterm_score) || !isValidScore(final_score)) {
    return res.status(400).json({ ok: false, message: 'Các đầu điểm phải là số trong khoảng từ 0 đến 10.' });
  }

  try {
    const [students] = await pool.query('SELECT student_code FROM students WHERE student_code = ?', [student_code]);
    if (students.length === 0) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy học sinh để nhập điểm.' });
    }

    await pool.query(
      `INSERT INTO grades (student_code, semester, subject_name, tx_score, midterm_score, final_score)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         tx_score = VALUES(tx_score),
         midterm_score = VALUES(midterm_score),
         final_score = VALUES(final_score)`,
      [student_code, semester, subject_name, Number(tx_score), Number(midterm_score), Number(final_score)]
    );

    const avg_score = calcSubjectAvg(tx_score, midterm_score, final_score);
    return res.json({
      ok: true,
      avg_score,
      message: `Đã lưu điểm môn ${subject_name} (${semester}) cho ${student_code}.`,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi lưu điểm.' });
  }
});

router.delete('/grades/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ ok: false, message: 'Mã dòng điểm không hợp lệ.' });
  }
  try {
    const [result] = await pool.query('DELETE FROM grades WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy dòng điểm cần xóa.' });
    }
    return res.json({ ok: true, message: 'Đã xóa dòng điểm.' });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi xóa điểm.' });
  }
});

// =====================================================================
// 4. CAP NHAT NOI DUNG CAC TRANG (TRANG CHU / GIOI THIEU / LIEN HE)
// =====================================================================

router.put('/info', async (req, res) => {
  const allowedKeys = ['home_intro', 'about_intro', 'contact_info'];
  const updates = allowedKeys
    .filter((k) => req.body[k] !== undefined)
    .map((k) => [k, String(req.body[k]).trim()]);

  if (updates.length === 0) {
    return res.status(400).json({ ok: false, message: 'Không có nội dung nào để cập nhật.' });
  }

  try {
    for (const [key, val] of updates) {
      await pool.query(
        'INSERT INTO site_info (info_key, info_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE info_value = VALUES(info_value)',
        [key, val]
      );
    }
    return res.json({ ok: true, message: 'Đã cập nhật nội dung các trang thành công.' });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi cập nhật nội dung.' });
  }
});

// =====================================================================
// 5. QUAN LY BINH LUAN & Y KIEN LIEN HE (XEM DANH SACH + XOA)
// =====================================================================

router.get('/comments', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, student_code, author_name, author_email, content, rating, created_at FROM comments ORDER BY created_at DESC, id DESC'
    );
    return res.json({ ok: true, comments: rows });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi tải danh sách bình luận.' });
  }
});

router.delete('/comments/:id', async (req, res) => {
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
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi xóa bình luận.' });
  }
});

router.get('/contacts', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, sender_name, email, message, created_at FROM contacts ORDER BY created_at DESC, id DESC'
    );
    return res.json({ ok: true, contacts: rows });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi tải danh sách liên hệ.' });
  }
});

router.delete('/contacts/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ ok: false, message: 'Mã liên hệ không hợp lệ.' });
  }
  try {
    const [result] = await pool.query('DELETE FROM contacts WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy tin nhắn liên hệ.' });
    }
    return res.json({ ok: true, message: 'Đã xóa tin nhắn liên hệ.' });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Lỗi máy chủ khi xóa liên hệ.' });
  }
});

module.exports = router;
