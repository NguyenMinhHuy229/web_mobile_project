const mysql = require('mysql2/promise');

const FIXED_SUBJECTS = [
  'Toán học', 'Ngữ văn', 'Tiếng Anh', 'Vật lý',
  'Hóa học', 'Sinh học', 'Lịch sử', 'Tin học',
];

// Doi mat khau MySQL tren may cua ban tai day
const pool = mysql.createPool({
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '12345',
  database: 'school_grades_db',
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true,
});

// Tinh diem trung binh mon: (TX*1 + GK*2 + CK*3) / 6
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
