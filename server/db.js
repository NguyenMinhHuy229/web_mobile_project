// Ket noi MySQL va ham tinh diem trung binh (Slide 61 bai 05)
const path = require('path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const FIXED_SUBJECTS = [
  'Toán học', 'Ngữ văn', 'Tiếng Anh', 'Vật lý',
  'Hóa học', 'Sinh học', 'Lịch sử', 'Tin học',
];

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'school_grades_db',
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true,
});

// Cong thuc tinh diem trung binh mon: (TX*1 + GK*2 + CK*3) / 6
function calcSubjectAvg(tx, gk, ck) {
  const tong = Number(tx) + Number(gk) * 2 + Number(ck) * 3;
  return Number((tong / 6).toFixed(2));
}

// Xep loai hoc luc theo diem trung binh
function classifyAverage(avg) {
  if (avg >= 8.0) return 'Tốt';
  if (avg >= 6.5) return 'Khá';
  if (avg >= 5.0) return 'Đạt';
  return 'Chưa đạt';
}

module.exports = { pool, FIXED_SUBJECTS, calcSubjectAvg, classifyAverage };
