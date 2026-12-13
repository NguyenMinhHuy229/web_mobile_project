const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const FileStore = require('session-file-store')(session);

require('dotenv').config({ path: path.join(__dirname, '.env') });

const { attachUser } = require('./auth');
const apiRoutes = require('./routes/api');
const adminRoutes = require('./routes/admin');

const app = express();

// 1. CORS cho phep Mobile App (Expo Go) va trinh duyet goi API
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

// 2. Doc du lieu JSON, form va cookie
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// 3. Quan ly phien dang nhap bang express-session + session-file-store (Slide 56 bai 05)
app.use(
  session({
    store: new FileStore({
      path: path.join(__dirname, 'sessions'),
      logFn: () => {},
    }),
    secret: process.env.SESSION_SECRET || 'school_portal_session_fallback',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

// 4. Gan req.user tu Session (Web) hoac Bearer JWT (Mobile)
app.use(attachUser);

// 5. Dang ky REST API dung chung cho Website & Mobile App
app.use('/api/admin', adminRoutes);
app.use('/api', apiRoutes);

// 6. Chi mo cong HTTP khi chay truc tiep (node server.js), khong mo khi chay unit test
if (require.main === module) {
  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server dang chay tai: http://localhost:${PORT}`);
  });
}

module.exports = { app };
