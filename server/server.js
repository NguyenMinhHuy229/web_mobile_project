const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const FileStore = require('session-file-store')(session);

require('dotenv').config({ path: path.join(__dirname, '.env') });

const { attachUser } = require('./auth');
const pageRoutes = require('./routes/pages');
const apiRoutes = require('./routes/api');

const app = express();

// 1. Cau hinh EJS va thu muc file tinh (CSS, JS)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

// 2. Cho phep Mobile App goi API va doc du lieu JSON / form / cookie
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use((req, res, next) => {
  if (!req.body || typeof req.body !== 'object') req.body = {};
  next();
});
app.use(cookieParser());

// 3. Quan ly phien dang nhap Web bang express-session (Slide 56 bai 05)
app.use(
  session({
    store: new FileStore({ path: path.join(__dirname, 'sessions'), logFn: () => {} }),
    secret: process.env.SESSION_SECRET || 'school_portal_session_secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 24 * 60 * 60 * 1000 },
  })
);

// 4. Gan req.user tu Session (Web) hoac Bearer JWT (Mobile)
app.use(attachUser);

// 5. Dang ky API va 5 trang Website
app.use('/api', apiRoutes);
app.use('/', pageRoutes);

if (require.main === module) {
  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server dang chay tai: http://localhost:${PORT}`);
  });
}

module.exports = { app };
