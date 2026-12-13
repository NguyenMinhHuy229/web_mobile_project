const express = require('express');
const { pool, FIXED_SUBJECTS } = require('../db');

const router = express.Router();

// Middleware dem tong luot xem toan Website (chi tang khi mo cac trang HTML)
async function countPageView(req, res, next) {
  try {
    await pool.query(
      `INSERT INTO site_info (info_key, info_value) VALUES ('total_views', '1')
       ON DUPLICATE KEY UPDATE info_value = CAST(CAST(info_value AS UNSIGNED) + 1 AS CHAR)`
    );
  } catch (err) {
    // Khong chan hien thi trang neu dem view loi tam thoi
  }
  return next();
}

// Ham tien ich lay noi dung trang tu bang site_info
async function loadSiteInfo() {
  const [rows] = await pool.query(
    "SELECT info_key, info_value FROM site_info WHERE info_key IN ('home_intro', 'about_intro', 'contact_info', 'total_views')"
  );
  const info = { home_intro: '', about_intro: '', contact_info: '', total_views: '0' };
  for (const r of rows) {
    info[r.info_key] = r.info_value;
  }
  return info;
}

// 1. Trang chu (/)
router.get('/', countPageView, async (req, res) => {
  try {
    const info = await loadSiteInfo();
    const [[sRow]] = await pool.query('SELECT COUNT(*) AS c FROM students');
    const [[cRow]] = await pool.query('SELECT COUNT(*) AS c FROM comments');
    return res.render('index', {
      title: 'Trang chủ — Cổng Quản Lý Điểm THPT Chu Văn An',
      activePage: 'home',
      user: req.user || null,
      info,
      studentCount: sRow.c,
      commentCount: cRow.c,
    });
  } catch (err) {
    return res.status(500).send('Lỗi máy chủ khi tải Trang chủ.');
  }
});

// 2. Trang gioi thieu & thong tin lien he (/about)
router.get('/about', countPageView, async (req, res) => {
  try {
    const info = await loadSiteInfo();
    return res.render('about', {
      title: 'Giới thiệu & Liên hệ — THPT Chu Văn An',
      activePage: 'about',
      user: req.user || null,
      info,
    });
  } catch (err) {
    return res.status(500).send('Lỗi máy chủ khi tải trang Giới thiệu.');
  }
});

// 3. Trang dang nhap (/login)
router.get('/login', countPageView, (req, res) => {
  if (req.user) {
    return res.redirect(req.user.role === 'admin' ? '/admin' : `/student/${req.user.student_code}`);
  }
  return res.render('login', {
    title: 'Đăng nhập — THPT Chu Văn An',
    activePage: 'login',
    user: null,
  });
});

// 4. Trang hien thi noi dung theo ma hoc sinh (/student/:code) — co chong IDOR
router.get('/student/:code', countPageView, (req, res) => {
  if (!req.user) {
    return res.redirect('/login');
  }
  const code = String(req.params.code || '').trim();
  if (req.user.role !== 'admin' && req.user.student_code !== code) {
    return res
      .status(403)
      .send(
        `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Không có quyền</title><link rel="stylesheet" href="/style.css"></head><body><div class="container section"><div class="card auth-card"><h2>403 — Không có quyền truy cập</h2><p class="text-muted">Bạn chỉ được phép xem bảng điểm của chính mình.</p><a class="btn btn-primary" href="/student/${encodeURIComponent(req.user.student_code)}">Về bảng điểm của tôi</a></div></div></body></html>`
      );
  }
  return res.render('student', {
    title: `Bảng điểm ${code} — THPT Chu Văn An`,
    activePage: 'student',
    user: req.user,
    studentCode: code,
  });
});

// 5. Trang quan tri (/admin) — chi tai khoan admin duoc truy cap
router.get('/admin', countPageView, (req, res) => {
  if (!req.user) {
    return res.redirect('/login');
  }
  if (req.user.role !== 'admin') {
    return res
      .status(403)
      .send(
        '<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Không có quyền</title><link rel="stylesheet" href="/style.css"></head><body><div class="container section"><div class="card auth-card"><h2>403 — Khu vực chỉ dành cho Quản trị viên</h2><p class="text-muted">Tài khoản học sinh không được phép truy cập Trang quản trị.</p><a class="btn btn-primary" href="/">Về Trang chủ</a></div></div></body></html>'
      );
  }
  return res.render('admin', {
    title: 'Trang Quản Trị — THPT Chu Văn An',
    activePage: 'admin',
    user: req.user,
    subjects: FIXED_SUBJECTS,
  });
});

module.exports = { router, countPageView, loadSiteInfo };
