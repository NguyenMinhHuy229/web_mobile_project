const crypto = require('crypto');
const path = require('path');
const jwt = require('jsonwebtoken');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const JWT_SECRET = process.env.JWT_SECRET || 'school_portal_jwt_secret';

// Ma hoa mat khau bang crypto.scrypt + salt ngau nhien (khong luu mat khau chu tran)
function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

// Kiem tra mat khau khi dang nhap
function verifyPassword(plain, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(String(plain), salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

// Tao & kiem tra JWT cho Mobile App (theo Slide 16-18 bai 11)
function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
      student_code: user.student_code || null,
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

// Middleware gan req.user tu Session (Web) hoac Bearer JWT (Mobile)
function attachUser(req, res, next) {
  if (req.session && req.session.user) {
    req.user = req.session.user;
    return next();
  }
  const auth = req.get('Authorization') || '';
  if (auth.startsWith('Bearer ')) {
    const decoded = verifyToken(auth.slice(7).trim());
    if (decoded) {
      req.user = {
        id: decoded.id,
        username: decoded.username,
        full_name: decoded.full_name,
        role: decoded.role,
        student_code: decoded.student_code || null,
      };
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

// Chi cho phep tai khoan admin
function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập.' });
  if (req.user.role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Chỉ Quản trị viên mới có quyền thực hiện.' });
  }
  return next();
}

// Chong IDOR: hoc sinh chi duoc xem dung ma cua minh, admin xem duoc moi ma
function requireStudentAccess(req, res, next) {
  if (!req.user) return res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập.' });
  const code = String(req.params.code || '').trim();
  if (req.user.role === 'admin' || req.user.student_code === code) {
    return next();
  }
  return res.status(403).json({ ok: false, message: 'Bạn chỉ được phép xem bảng điểm của chính mình.' });
}

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  attachUser,
  requireAuth,
  requireAdmin,
  requireStudentAccess,
};
