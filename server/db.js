const path = require('path');
const mysql = require('mysql2/promise');

// Nap bien moi truong tu server/.env
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Danh sach 8 mon pho thong co dinh cho moi hoc sinh
const FIXED_SUBJECTS = [
  'Toán học',
  'Ngữ văn',
  'Tiếng Anh',
  'Vật lý',
  'Hóa học',
  'Sinh học',
  'Lịch sử',
  'Tin học',
];

// Connection Pool ket noi MySQL 8.0 (allowPublicKeyRetrieval ho tro caching_sha2_password tren localhost)
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'school_grades_db',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true,
});

// Cong thuc tinh diem trung binh mon (Thong tu 22: TX x1, GK x2, CK x3 / 6)
function calcSubjectAvg(tx, midterm, finalScore) {
  const value = (Number(tx) + Number(midterm) * 2 + Number(finalScore) * 3) / 6;
  return Number(value.toFixed(2));
}

// Xep loai hoc luc theo diem trung binh
function classifyAverage(avg) {
  const num = Number(avg);
  if (num >= 8.0) return 'Tốt';
  if (num >= 6.5) return 'Khá';
  if (num >= 5.0) return 'Đạt';
  return 'Chưa đạt';
}

module.exports = {
  pool,
  FIXED_SUBJECTS,
  calcSubjectAvg,
  classifyAverage,
};
