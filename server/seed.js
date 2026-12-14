const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.join(__dirname, '.env') });
const { FIXED_SUBJECTS } = require('./db');
const { hashPassword } = require('./auth');

// 3 hoc sinh mau dung chung 8 mon pho thong co dinh
const SAMPLE_STUDENTS = [
  {
    code: 'HS001',
    name: 'Nguyễn Minh Anh',
    cls: '12A1',
    scores: {
      HK1: [[8.5, 9.0, 9.2], [8.0, 7.8, 8.2], [8.8, 8.5, 9.0], [8.2, 8.6, 8.8], [8.0, 8.4, 8.5], [7.8, 8.0, 8.3], [8.0, 8.2, 8.4], [9.5, 9.2, 9.6]],
      HK2: [[9.0, 9.2, 9.5], [8.2, 8.0, 8.5], [9.0, 8.8, 9.2], [8.5, 8.8, 9.0], [8.4, 8.5, 8.8], [8.0, 8.2, 8.5], [8.3, 8.4, 8.6], [9.6, 9.5, 9.8]],
    },
  },
  {
    code: 'HS002',
    name: 'Trần Quốc Bảo',
    cls: '12A1',
    scores: {
      HK1: [[7.0, 7.2, 7.5], [8.5, 8.6, 8.8], [8.0, 8.2, 8.4], [6.8, 7.0, 7.2], [7.0, 6.8, 7.1], [7.4, 7.5, 7.6], [8.6, 8.8, 9.0], [7.8, 8.0, 8.2]],
      HK2: [[7.5, 7.8, 8.0], [8.8, 9.0, 9.0], [8.4, 8.5, 8.8], [7.2, 7.4, 7.6], [7.2, 7.4, 7.5], [7.6, 7.8, 8.0], [8.8, 9.0, 9.2], [8.0, 8.2, 8.5]],
    },
  },
  {
    code: 'HS003',
    name: 'Lê Thu Hà',
    cls: '12A2',
    scores: {
      HK1: [[6.5, 6.8, 7.0], [7.8, 8.0, 8.1], [7.5, 7.6, 7.8], [5.8, 6.0, 6.2], [6.0, 6.2, 6.0], [7.0, 7.2, 7.4], [7.6, 7.8, 8.0], [7.2, 7.5, 7.6]],
      HK2: [[7.0, 7.2, 7.4], [8.0, 8.2, 8.4], [7.8, 8.0, 8.2], [6.4, 6.5, 6.8], [6.5, 6.6, 6.8], [7.4, 7.5, 7.8], [8.0, 8.1, 8.2], [7.8, 8.0, 8.0]],
    },
  },
];

// Binh luan mau do chinh cac hoc sinh gui tren bang diem cua minh
const SAMPLE_COMMENTS = [
  ['HS001', 'Nguyễn Minh Anh', 'hs001@school.edu.vn', 'Em đã kiểm tra đủ điểm 8 môn học kỳ 1 và học kỳ 2, bảng điểm hiển thị rất rõ ràng.', 5],
  ['HS002', 'Trần Quốc Bảo', 'hs002@school.edu.vn', 'Nhờ thầy cô kiểm tra giúp em điểm giữa kỳ môn Vật lý Học kỳ 1 ạ.', 4],
  ['HS003', 'Lê Thu Hà', 'hs003@school.edu.vn', 'Tra cứu điểm nhanh và dễ xem, em sẽ cố gắng cải thiện môn Hóa học.', 4],
];

const DEFAULT_INFO = [
  ['home_intro', 'Hệ thống Quản lý Điểm Trường Phổ Thông giúp nhà trường cập nhật điểm số minh bạch và hỗ trợ học sinh tra cứu kết quả học tập 8 môn học theo từng học kỳ trên cả Website và ứng dụng di động.'],
  ['about_intro', 'Hệ thống Quản lý Điểm Trường Phổ Thông được xây dựng nhằm kết nối nhà trường và học sinh trong việc theo dõi điểm Thường xuyên, Giữa kỳ, Cuối kỳ cũng như tiếp nhận ý kiến phúc khảo nhanh chóng.'],
  ['contact_info', 'Phòng Giáo vụ Trường Phổ Thông | Hotline: (024) 0000 1234 | Email: giaovu@school.edu.vn | Giờ làm việc: Thứ 2 – Thứ 7 (07:30 – 17:00)'],
  ['total_views', '0'],
];

async function runSeed() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: true,
  });

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'database.sql'), 'utf8');
    await conn.query(schemaSql);
    await conn.query(`USE ${process.env.DB_NAME || 'school_grades_db'}`);

    // Tai khoan admin: admin / Admin@123
    await conn.query(
      "INSERT INTO users (username, password_hash, full_name, role, student_code) VALUES (?, ?, ?, 'admin', NULL)",
      ['admin', hashPassword('Admin@123'), 'Quản trị viên']
    );

    // 3 hoc sinh mau: HS001..HS003 / 123456
    const studentHash = hashPassword('123456');
    for (const s of SAMPLE_STUDENTS) {
      await conn.query(
        'INSERT INTO students (student_code, full_name, class_name) VALUES (?, ?, ?)',
        [s.code, s.name, s.cls]
      );
      await conn.query(
        "INSERT INTO users (username, password_hash, full_name, role, student_code) VALUES (?, ?, ?, 'user', ?)",
        [s.code, studentHash, s.name, s.code]
      );
      for (const sem of ['HK1', 'HK2']) {
        for (let i = 0; i < FIXED_SUBJECTS.length; i++) {
          const [tx, mid, fin] = s.scores[sem][i];
          await conn.query(
            'INSERT INTO grades (student_code, semester, subject_name, tx_score, midterm_score, final_score) VALUES (?, ?, ?, ?, ?, ?)',
            [s.code, sem, FIXED_SUBJECTS[i], tx, mid, fin]
          );
        }
      }
    }

    for (const row of SAMPLE_COMMENTS) {
      await conn.query(
        'INSERT INTO comments (student_code, author_name, author_email, content, rating) VALUES (?, ?, ?, ?, ?)',
        row
      );
    }

    for (const [key, val] of DEFAULT_INFO) {
      await conn.query('INSERT INTO site_info (info_key, info_value) VALUES (?, ?)', [key, val]);
    }

    console.log('SEED_OK: Da khoi tao CSDL school_grades_db va du lieu mau!');
  } finally {
    await conn.end();
  }
}

runSeed().catch((err) => {
  console.error('SEED_ERR:', err.message);
  process.exit(1);
});
