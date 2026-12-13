const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.join(__dirname, '.env') });
const { FIXED_SUBJECTS } = require('./db');
const { hashPassword } = require('./auth');

// Du lieu mau: 3 hoc sinh cung hoc 8 mon pho thong co dinh
const SAMPLE_STUDENTS = [
  {
    student_code: 'HS001',
    full_name: 'Nguyễn Minh Anh',
    class_name: '12A1',
    school_year: '2026-2027',
    teacher_note: 'Học sinh chăm ngoan, có năng lực nổi trội ở các môn Khoa học Tự nhiên và Tin học.',
    scores: {
      HK1: [
        [8.5, 9.0, 9.2],
        [8.0, 7.8, 8.2],
        [8.8, 8.5, 9.0],
        [8.2, 8.6, 8.8],
        [8.0, 8.4, 8.5],
        [7.8, 8.0, 8.3],
        [8.0, 8.2, 8.4],
        [9.5, 9.2, 9.6],
      ],
      HK2: [
        [9.0, 9.2, 9.5],
        [8.2, 8.0, 8.5],
        [9.0, 8.8, 9.2],
        [8.5, 8.8, 9.0],
        [8.4, 8.5, 8.8],
        [8.0, 8.2, 8.5],
        [8.3, 8.4, 8.6],
        [9.6, 9.5, 9.8],
      ],
    },
  },
  {
    student_code: 'HS002',
    full_name: 'Trần Quốc Bảo',
    class_name: '12A1',
    school_year: '2026-2027',
    teacher_note: 'Tiến bộ rõ rệt trong học kỳ 2, phát huy tốt môn Ngữ văn, Lịch sử và Ngoại ngữ.',
    scores: {
      HK1: [
        [7.0, 7.2, 7.5],
        [8.5, 8.6, 8.8],
        [8.0, 8.2, 8.4],
        [6.8, 7.0, 7.2],
        [7.0, 6.8, 7.1],
        [7.4, 7.5, 7.6],
        [8.6, 8.8, 9.0],
        [7.8, 8.0, 8.2],
      ],
      HK2: [
        [7.5, 7.8, 8.0],
        [8.8, 9.0, 9.0],
        [8.4, 8.5, 8.8],
        [7.2, 7.4, 7.6],
        [7.2, 7.4, 7.5],
        [7.6, 7.8, 8.0],
        [8.8, 9.0, 9.2],
        [8.0, 8.2, 8.5],
      ],
    },
  },
  {
    student_code: 'HS003',
    full_name: 'Lê Thu Hà',
    class_name: '12A2',
    school_year: '2026-2027',
    teacher_note: 'Cần ôn tập thêm môn Vật lý và Hóa học để nâng cao điểm trung bình cuối năm.',
    scores: {
      HK1: [
        [6.5, 6.8, 7.0],
        [7.8, 8.0, 8.1],
        [7.5, 7.6, 7.8],
        [5.8, 6.0, 6.2],
        [6.0, 6.2, 6.0],
        [7.0, 7.2, 7.4],
        [7.6, 7.8, 8.0],
        [7.2, 7.5, 7.6],
      ],
      HK2: [
        [7.0, 7.2, 7.4],
        [8.0, 8.2, 8.4],
        [7.8, 8.0, 8.2],
        [6.4, 6.5, 6.8],
        [6.5, 6.6, 6.8],
        [7.4, 7.5, 7.8],
        [8.0, 8.1, 8.2],
        [7.8, 8.0, 8.0],
      ],
    },
  },
];

const SAMPLE_COMMENTS = [
  ['HS001', 'Phụ huynh Minh Anh', 'ph.minhanh@gmail.com', 'Bảng điểm hiển thị rõ từng cột hệ số, gia đình rất yên tâm theo dõi.', 5],
  ['HS001', 'Nguyễn Minh Anh', 'hs001@thptchuvanan.edu.vn', 'Em đã kiểm tra đủ điểm 8 môn học kỳ 1 và học kỳ 2, cảm ơn thầy cô!', 5],
  ['HS002', 'Trần Quốc Bảo', 'hs002@thptchuvanan.edu.vn', 'Nhờ thầy xem lại giúp em điểm giữa kỳ môn Vật lý HK1 ạ.', 4],
  ['HS002', 'Phụ huynh Quốc Bảo', 'ph.quocbao@gmail.com', 'Rất tiện lợi khi xem được cả nhận xét giáo viên chủ nhiệm.', 5],
  ['HS003', 'Lê Thu Hà', 'hs003@thptchuvanan.edu.vn', 'Hệ thống tra cứu nhanh và dễ hiểu, em sẽ cố gắng cải thiện môn Hóa.', 4],
];

const SAMPLE_CONTACTS = [
  ['Phạm Văn Hùng', 'pvhung@gmail.com', 'Nhà trường cho tôi hỏi lịch họp phụ huynh cuối học kỳ 2 của khối 12 vào ngày nào ạ?'],
  ['Nguyễn Lan Phương', 'lanphuong@gmail.com', 'Tôi muốn đăng ký bộ sổ tay ôn thi THPT và đồng phục mới cho con lớp 10.'],
];

const DEFAULT_SITE_INFO = [
  [
    'home_intro',
    'Cổng thông tin Quản lý Điểm Trường THPT Chu Văn An giúp nhà trường, giáo viên, học sinh và phụ huynh tra cứu kết quả học tập minh bạch, cập nhật nhanh chóng theo từng học kỳ trên cả Website và ứng dụng di động.',
  ],
  [
    'about_intro',
    'Trường THPT Chu Văn An được thành lập với sứ mệnh xây dựng môi trường giáo dục toàn diện, hiện đại và gắn kết chặt chẽ giữa nhà trường với gia đình. Hệ thống quản lý điểm trực tuyến hỗ trợ theo dõi chi tiết điểm thường xuyên, giữa kỳ, cuối kỳ và tiếp nhận phản hồi phúc khảo kịp thời.',
  ],
  [
    'contact_info',
    'Địa chỉ: Số 10 Thụy Khuê, Tây Hồ, Hà Nội | Hotline: (024) 3823 3139 | Email: giaovu@thptchuvanan.edu.vn | Giờ làm việc: Thứ 2 – Thứ 7 (07:30 – 17:00)',
  ],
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
    // 1. Tao database va 6 bang tu database.sql
    const sqlPath = path.join(__dirname, 'database.sql');
    const schemaSql = fs.readFileSync(sqlPath, 'utf8');
    await conn.query(schemaSql);
    await conn.query(`USE ${process.env.DB_NAME || 'school_grades_db'}`);

    // 2. Tao tai khoan admin mac dinh (admin / Admin@123)
    const adminHash = hashPassword('Admin@123');
    await conn.query(
      `INSERT INTO users (username, password_hash, full_name, role, student_code)
       VALUES (?, ?, ?, 'admin', NULL)
       ON DUPLICATE KEY UPDATE full_name = VALUES(full_name)`,
      ['admin', adminHash, 'Giáo vụ Nhà trường']
    );

    // 3. Tao 3 hoc sinh mau + tai khoan dang nhap + bang diem 8 mon x 2 ky
    const defaultStudentHash = hashPassword('123456');
    for (const s of SAMPLE_STUDENTS) {
      await conn.query(
        `INSERT INTO students (student_code, full_name, class_name, school_year, teacher_note)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           full_name = VALUES(full_name),
           class_name = VALUES(class_name),
           school_year = VALUES(school_year),
           teacher_note = VALUES(teacher_note)`,
        [s.student_code, s.full_name, s.class_name, s.school_year, s.teacher_note]
      );

      await conn.query(
        `INSERT INTO users (username, password_hash, full_name, role, student_code)
         VALUES (?, ?, ?, 'user', ?)
         ON DUPLICATE KEY UPDATE full_name = VALUES(full_name)`,
        [s.student_code, defaultStudentHash, s.full_name, s.student_code]
      );

      for (const semester of ['HK1', 'HK2']) {
        const list = s.scores[semester];
        for (let i = 0; i < FIXED_SUBJECTS.length; i++) {
          const [tx, mid, fin] = list[i];
          await conn.query(
            `INSERT INTO grades (student_code, semester, subject_name, tx_score, midterm_score, final_score)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               tx_score = VALUES(tx_score),
               midterm_score = VALUES(midterm_score),
               final_score = VALUES(final_score)`,
            [s.student_code, semester, FIXED_SUBJECTS[i], tx, mid, fin]
          );
        }
      }
    }

    // 4. Nap binh luan mau neu bang dang trong
    const [[commentCount]] = await conn.query('SELECT COUNT(*) AS c FROM comments');
    if (commentCount.c === 0) {
      for (const row of SAMPLE_COMMENTS) {
        await conn.query(
          'INSERT INTO comments (student_code, author_name, author_email, content, rating) VALUES (?, ?, ?, ?, ?)',
          row
        );
      }
    }

    // 5. Nap lien he mau neu bang dang trong
    const [[contactCount]] = await conn.query('SELECT COUNT(*) AS c FROM contacts');
    if (contactCount.c === 0) {
      for (const row of SAMPLE_CONTACTS) {
        await conn.query('INSERT INTO contacts (sender_name, email, message) VALUES (?, ?, ?)', row);
      }
    }

    // 6. Nap site_info mac dinh (khong ghi de noi dung/view da co)
    for (const [key, val] of DEFAULT_SITE_INFO) {
      await conn.query(
        'INSERT IGNORE INTO site_info (info_key, info_value) VALUES (?, ?)',
        [key, val]
      );
    }

    console.log('SEED_OK: Da khoi tao CSDL school_grades_db va du lieu mau thanh cong!');
  } finally {
    await conn.end();
  }
}

runSeed().catch((err) => {
  console.error('SEED_ERR:', err.message);
  process.exit(1);
});
