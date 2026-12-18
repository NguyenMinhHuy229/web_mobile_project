const path = require('path');
const mysql = require('mysql2/promise');

// Nap thong tin ket noi MySQL tu file .env
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Danh sach 8 mon pho thong co dinh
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

// Tao ket noi MySQL (theo Slide 61 bai 05. Server-Side Development)
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'school_grades_db',
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true,
});

// Tinh diem trung binh mon: (TX * 1 + GK * 2 + CK * 3) / 6
function calcSubjectAvg(tx, midterm, finalScore) {
  const diemTx = Number(tx);
  const diemGk = Number(midterm);
  const diemCk = Number(finalScore);
  const tong = diemTx + diemGk * 2 + diemCk * 3;
  const trungBinh = tong / 6;
  return Number(trungBinh.toFixed(2));
}

// Xep loai hoc luc theo diem trung binh
function classifyAverage(avg) {
  const diem = Number(avg);
  if (diem >= 8.0) {
    return 'Tốt';
  }
  if (diem >= 6.5) {
    return 'Khá';
  }
  if (diem >= 5.0) {
    return 'Đạt';
  }
  return 'Chưa đạt';
}

module.exports = {
  pool,
  FIXED_SUBJECTS,
  calcSubjectAvg,
  classifyAverage,
};
