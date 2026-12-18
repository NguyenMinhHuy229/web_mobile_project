const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const FileStore = require('session-file-store')(session);

require('dotenv').config({ path: path.join(__dirname, '.env') });

const { pool } = require('./db');
const { attachUser } = require('./auth');
const apiRoutes = require('./routes/api');

const app = express();
const PUBLIC_DIR = path.join(__dirname, 'public');

// 1. Cho phep Mobile App goi API va doc JSON / form / cookie
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use((req, res, next) => {
  if (!req.body || typeof req.body !== 'object') {
    req.body = {};
  }
  next();
});
app.use(cookieParser());

// 2. Quan ly phien dang nhap Web bang express-session (Slide 56 bai 05)
app.use(
  session({
    store: new FileStore({ path: path.join(__dirname, 'sessions'), logFn: () => {} }),
    secret: process.env.SESSION_SECRET || 'school_portal_session_secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 24 * 60 * 60 * 1000 },
  })
);

// 3. Gan req.user tu Session (Web) hoac JWT (Mobile)
app.use(attachUser);

// Ham tang tong luot xem toan Website khi mo 1 trang HTML
async function addPageView() {
  try {
    await pool.query(
      `INSERT INTO site_info (info_key, info_value) VALUES ('total_views', '1')
       ON DUPLICATE KEY UPDATE info_value = CAST(CAST(info_value AS UNSIGNED) + 1 AS CHAR)`
    );
  } catch (err) {
    // Khong chan hien thi trang neu dem view loi
  }
}

// 4. Phuc vu 5 trang HTML thuan (khong dung EJS) + dem luot xem & kiem tra quyen
app.get(['/', '/index.html'], async (req, res) => {
  await addPageView();
  return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.get(['/about', '/about.html'], async (req, res) => {
  await addPageView();
  return res.sendFile(path.join(PUBLIC_DIR, 'about.html'));
});

app.get(['/login', '/login.html'], async (req, res) => {
  if (req.user) {
    if (req.user.role === 'admin') return res.redirect('/admin');
    return res.redirect('/student/' + req.user.student_code);
  }
  await addPageView();
  return res.sendFile(path.join(PUBLIC_DIR, 'login.html'));
});

app.get(['/student/:code', '/student.html'], async (req, res) => {
  if (!req.user) {
    return res.redirect('/login');
  }
  const code = String(req.params.code || req.query.code || '').trim();
  if (req.user.role !== 'admin' && req.user.student_code !== code) {
    return res.status(403).send(
      '<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Không có quyền</title><link rel="stylesheet" href="/style.css"></head><body><div class="container"><div class="box"><h2>403 — Không có quyền truy cập</h2><p>Bạn chỉ được phép xem bảng điểm của chính mình.</p><a class="btn" href="/student/' +
        encodeURIComponent(req.user.student_code) +
        '">Về bảng điểm của tôi</a></div></div></body></html>'
    );
  }
  await addPageView();
  return res.sendFile(path.join(PUBLIC_DIR, 'student.html'));
});

app.get(['/admin', '/admin.html'], async (req, res) => {
  if (!req.user) {
    return res.redirect('/login');
  }
  if (req.user.role !== 'admin') {
    return res.status(403).send(
      '<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Không có quyền</title><link rel="stylesheet" href="/style.css"></head><body><div class="container"><div class="box"><h2>403 — Chỉ dành cho Quản trị viên</h2><p>Tài khoản học sinh không được phép vào Trang quản trị.</p><a class="btn" href="/">Về Trang chủ</a></div></div></body></html>'
    );
  }
  await addPageView();
  return res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
});

// 5. Phuc vu file tinh (style.css, common.js, ...) va REST API (/api/*)
app.use(express.static(PUBLIC_DIR));
app.use('/api', apiRoutes);

if (require.main === module) {
  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log('Server dang chay tai: http://localhost:' + PORT);
  });
}

module.exports = { app };
