const crypto = require('crypto');
const path = require('path');
const jwt = require('jsonwebtoken');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const JWT_SECRET = process.env.JWT_SECRET || 'school_portal_jwt_fallback_key';

// Ma hoa mat khau bang crypto.scrypt + salt ngau nhien (khong luu mat khau chu tran)
function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

// Kiem tra mat khau voi chuoi salt:hash da luu trong DB
function verifyPassword(plainPassword, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(String(plainPassword), salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

// Tao JWT cho Mobile App (dung Slide 16-18 bai 11. Networking.pptx)
function signToken(user) {
  const payload = {
    id: user.id,
    username: user.username,
    full_name: user.full_name,
    role: user.role,
    student_code: user.student_code || null,
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

// Giai ma & kiem tra tinh hop le cua JWT
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

// Middleware gan req.user thong nhat tu Session (Web) hoac Bearer JWT (Mobile)
function attachUser(req, res, next) {
  if (req.session && req.session.user) {
    req.user = req.session.user;
    return next();
  }

  const authHeader = req.get('Authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const decoded = verifyToken(token);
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

// Middleware bat buoc da dang nhap (tra 401 neu chua dang nhap)
function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập để tiếp tục.' });
  }
  return next();
}

// Middleware chi cho phep tai khoan admin (tra 403 neu la user thuong)
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập để tiếp tục.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Bạn không có quyền quản trị để thực hiện thao tác này.' });
  }
  return next();
}

// Middleware chong IDOR: user chi duoc xem/binh luan tren dung ma hoc sinh cua minh, admin xem moi ma
function requireStudentAccess(paramName = 'code') {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập để xem bảng điểm.' });
    }
    const targetCode = String(req.params[paramName] || '').trim();
    if (req.user.role === 'admin' || req.user.student_code === targetCode) {
      return next();
    }
    return res.status(403).json({
      ok: false,
      message: 'Bạn chỉ được phép xem và phản hồi trên bảng điểm của chính mình.',
    });
  };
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
