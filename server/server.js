const path = require('path');
const express = require('express');
const cors = require('cors');
const session = require('express-session');

const { pool } = require('./db');
const { attachUser } = require('./auth');
const apiRoutes = require('./routes/api');

const app = express();
const PUBLIC_DIR = path.join(__dirname, 'public');

// 1. Middleware co ban
app.use(cors());
app.use(express.json());
app.use(
  session({
    secret: 'school_portal_secret',
    resave: false,
    saveUninitialized: false,
  })
);
app.use(attachUser);

// Cong them 1 luot xem Website vao MySQL
async function addPageView() {
  await pool.query('UPDATE site_stats SET total_views = total_views + 1 WHERE id = 1');
}

// 2. 5 trang Website HTML thuan
app.get(['/', '/index.html'], async function (req, res) {
  await addPageView();
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.get(['/about', '/about.html'], async function (req, res) {
  await addPageView();
  res.sendFile(path.join(PUBLIC_DIR, 'about.html'));
});

app.get(['/login', '/login.html'], async function (req, res) {
  if (req.user) {
    if (req.user.role === 'admin') {
      return res.redirect('/admin');
    } else {
      return res.redirect('/student/' + req.user.student_code);
    }
  }
  await addPageView();
  res.sendFile(path.join(PUBLIC_DIR, 'login.html'));
});

app.get(['/student/:code', '/student.html'], async function (req, res) {
  if (!req.user) {
    return res.redirect('/login');
  }

  const code = req.params.code || req.query.code || '';
  if (req.user.role !== 'admin' && req.user.student_code !== code) {
    return res.status(403).send('<h2>403 - Bạn chỉ được xem bảng điểm của chính mình.</h2><a href="/student/' + req.user.student_code + '">Về bảng điểm của tôi</a>');
  }
  await addPageView();
  res.sendFile(path.join(PUBLIC_DIR, 'student.html'));
});

app.get(['/admin', '/admin.html'], async function (req, res) {
  if (!req.user) {
    return res.redirect('/login');
  }
  if (req.user.role !== 'admin') {
    return res.status(403).send('<h2>403 - Chỉ dành cho Quản trị viên.</h2><a href="/">Về Trang chủ</a>');
  }
  await addPageView();
  res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
});

// 3. Phuc vu file tinh (CSS, JS) va REST API
app.use(express.static(PUBLIC_DIR));
app.use('/api', apiRoutes);

app.listen(3000, '0.0.0.0', function () {
  console.log('Server dang chay tai: http://localhost:3000');
});
