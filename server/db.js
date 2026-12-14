const path = require('path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.join(__dirname, '.env') });

// 8 mon hoc pho thong co dinh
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

// Ket noi MySQL bang mysql2/promise (theo Slide 61 bai 05)
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'school_grades_db',
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true,
});

// Tinh diem trung binh mon: (TX x1 + GK x2 + CK x3) / 6
function calcSubjectAvg(tx, midterm, finalScore) {
  return Number(((Number(tx) + Number(midterm) * 2 + Number(finalScore) * 3) / 6).toFixed(2));
}

// Xep loai hoc luc theo diem trung binh
function classifyAverage(avg) {
  const n = Number(avg);
  if (n >= 8.0) return 'Tốt';
  if (n >= 6.5) return 'Khá';
  if (n >= 5.0) return 'Đạt';
  return 'Chưa đạt';
}

module.exports = { pool, FIXED_SUBJECTS, calcSubjectAvg, classifyAverage };
