// Xac thuc & phan quyen: bam mat khau SHA-256, Session (Web) va JWT (Mobile - Slide 17-18 bai 11)
const crypto = require('crypto');
const path = require('path');
const jwt = require('jsonwebtoken');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const JWT_SECRET = process.env.JWT_SECRET || 'school_portal_jwt_secret';

// Bam mat khau bang SHA-256 (khop voi ham SHA2 trong MySQL)
function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

// Tao token JWT cho Mobile App
function signToken(user) {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '24h' });
}

// Doc user tu Session (Web) hoac header Authorization Bearer (Mobile)
function attachUser(req, res, next) {
  if (req.session && req.session.user) {
    req.user = req.session.user;
    return next();
  }

  const header = req.get('Authorization') || '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7);
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      req.user = null;
    }
  }
  return next();
}

// Bat buoc da dang nhap
function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập.' });
  }
  return next();
}

// Chi tai khoan admin duoc phep
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Chỉ Quản trị viên mới có quyền thực hiện.' });
  }
  return next();
}

// Chong xem trom diem ban khac (IDOR): hoc sinh chi xem ma cua minh, admin xem moi ma
function requireStudentAccess(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập.' });
  }
  if (req.user.role === 'admin' || req.user.student_code === req.params.code) {
    return next();
  }
  return res.status(403).json({ ok: false, message: 'Bạn chỉ được xem bảng điểm của chính mình.' });
}

module.exports = {
  hashPassword,
  signToken,
  attachUser,
  requireAuth,
  requireAdmin,
  requireStudentAccess,
};
