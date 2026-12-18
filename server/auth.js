const crypto = require('crypto');
const path = require('path');
const jwt = require('jsonwebtoken');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const JWT_SECRET = process.env.JWT_SECRET || 'school_portal_jwt_secret';

// 1. Ma hoa mat khau co salt (Slide 88 bai 05: Protect passwords with hashing and salts)
function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return salt + ':' + hash;
}

// 2. Kiem tra mat khau nguoi dung nhap co khop voi chuoi da luu khong
function verifyPassword(plainPassword, storedValue) {
  if (!storedValue || storedValue.indexOf(':') === -1) {
    return false;
  }
  const parts = storedValue.split(':');
  const salt = parts[0];
  const savedHash = parts[1];

  const savedBuffer = Buffer.from(savedHash, 'hex');
  const inputBuffer = crypto.scryptSync(String(plainPassword), salt, 64);

  if (savedBuffer.length !== inputBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(savedBuffer, inputBuffer);
}

// 3. Tao JWT token cho Mobile App (Slide 17 bai 11. Networking)
function signToken(user) {
  const data = {
    id: user.id,
    username: user.username,
    full_name: user.full_name,
    role: user.role,
    student_code: user.student_code || null,
  };
  return jwt.sign(data, JWT_SECRET, { expiresIn: '24h' });
}

// 4. Kiem tra JWT token (Slide 18 bai 11. Networking)
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}

// 5. Gan thong tin nguoi dung (req.user) tu Session (Web) hoac JWT (Mobile)
function attachUser(req, res, next) {
  if (req.session && req.session.user) {
    req.user = req.session.user;
    return next();
  }

  const header = req.get('Authorization') || '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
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

// 6. Bat buoc phai dang nhap
function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập.' });
  }
  return next();
}

// 7. Chi tai khoan admin moi duoc phep goi
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Chỉ Quản trị viên mới có quyền thực hiện.' });
  }
  return next();
}

// 8. Chong xem trom diem ban khac (IDOR - Slide 85 bai 05)
function requireStudentAccess(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập.' });
  }
  const targetCode = String(req.params.code || '').trim();
  if (req.user.role === 'admin') {
    return next();
  }
  if (req.user.student_code === targetCode) {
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
