-- ============================================================
-- Co so du lieu: He thong Quan ly Diem Truong Pho Thong
-- ============================================================

DROP DATABASE IF EXISTS school_grades_db;
CREATE DATABASE school_grades_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE school_grades_db;

-- 1. Bang hoc sinh
CREATE TABLE students (
  student_code VARCHAR(20) PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  class_name VARCHAR(20) NOT NULL,
  school_year VARCHAR(20) DEFAULT '2026-2027'
);

-- 2. Bang tai khoan (2 vai tro: admin, user)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  student_code VARCHAR(20) NULL,
  FOREIGN KEY (student_code) REFERENCES students(student_code) ON DELETE CASCADE
);

-- 3. Bang diem (8 mon pho thong, HK1 & HK2)
CREATE TABLE grades (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_code VARCHAR(20) NOT NULL,
  semester ENUM('HK1', 'HK2') NOT NULL,
  subject_name VARCHAR(80) NOT NULL,
  tx_score DECIMAL(4,2) NOT NULL,
  midterm_score DECIMAL(4,2) NOT NULL,
  final_score DECIMAL(4,2) NOT NULL,
  UNIQUE KEY uq_grade (student_code, semester, subject_name),
  FOREIGN KEY (student_code) REFERENCES students(student_code) ON DELETE CASCADE
);

-- 4. Bang binh luan & danh gia cong khai
CREATE TABLE comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_code VARCHAR(20) NOT NULL,
  author_name VARCHAR(100) NOT NULL,
  author_email VARCHAR(120) NOT NULL,
  content TEXT NOT NULL,
  rating TINYINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_code) REFERENCES students(student_code) ON DELETE CASCADE
);

-- 5. Bang y kien lien he
CREATE TABLE contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sender_name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Bang noi dung trang & tong luot xem toan Website
CREATE TABLE site_info (
  info_key VARCHAR(50) PRIMARY KEY,
  info_value TEXT NOT NULL
);

CREATE TABLE site_stats (
  id INT PRIMARY KEY,
  total_views INT NOT NULL DEFAULT 0
);

-- ============================================================
-- DU LIEU MAU (1 admin + 3 hoc sinh HS001..HS003)
-- ============================================================

INSERT INTO students (student_code, full_name, class_name, school_year) VALUES
('HS001', 'Nguyễn Minh Anh', '12A1', '2026-2027'),
('HS002', 'Trần Quốc Bảo', '12A1', '2026-2027'),
('HS003', 'Lê Thu Hà', '12A2', '2026-2027');

-- Mat khau duoc bam bang SHA2: admin -> Admin@123 | HS001..HS003 -> 123456
INSERT INTO users (username, password_hash, full_name, role, student_code) VALUES
('admin', SHA2('Admin@123', 256), 'Quản trị viên', 'admin', NULL),
('HS001', SHA2('123456', 256), 'Nguyễn Minh Anh', 'user', 'HS001'),
('HS002', SHA2('123456', 256), 'Trần Quốc Bảo', 'user', 'HS002'),
('HS003', SHA2('123456', 256), 'Lê Thu Hà', 'user', 'HS003');

INSERT INTO grades (student_code, semester, subject_name, tx_score, midterm_score, final_score) VALUES
('HS001','HK1','Toán học',8.5,9.0,9.2), ('HS001','HK1','Ngữ văn',8.0,7.8,8.2),
('HS001','HK1','Tiếng Anh',8.8,8.5,9.0), ('HS001','HK1','Vật lý',8.2,8.6,8.8),
('HS001','HK1','Hóa học',8.0,8.4,8.5), ('HS001','HK1','Sinh học',7.8,8.0,8.3),
('HS001','HK1','Lịch sử',8.0,8.2,8.4), ('HS001','HK1','Tin học',9.5,9.2,9.6),
('HS001','HK2','Toán học',9.0,9.2,9.5), ('HS001','HK2','Ngữ văn',8.2,8.0,8.5),
('HS001','HK2','Tiếng Anh',9.0,8.8,9.2), ('HS001','HK2','Vật lý',8.5,8.8,9.0),
('HS001','HK2','Hóa học',8.4,8.5,8.8), ('HS001','HK2','Sinh học',8.0,8.2,8.5),
('HS001','HK2','Lịch sử',8.3,8.4,8.6), ('HS001','HK2','Tin học',9.6,9.5,9.8),

('HS002','HK1','Toán học',7.0,7.2,7.5), ('HS002','HK1','Ngữ văn',8.5,8.6,8.8),
('HS002','HK1','Tiếng Anh',8.0,8.2,8.4), ('HS002','HK1','Vật lý',6.8,7.0,7.2),
('HS002','HK1','Hóa học',7.0,6.8,7.1), ('HS002','HK1','Sinh học',7.4,7.5,7.6),
('HS002','HK1','Lịch sử',8.6,8.8,9.0), ('HS002','HK1','Tin học',7.8,8.0,8.2),
('HS002','HK2','Toán học',7.5,7.8,8.0), ('HS002','HK2','Ngữ văn',8.8,9.0,9.0),
('HS002','HK2','Tiếng Anh',8.4,8.5,8.8), ('HS002','HK2','Vật lý',7.2,7.4,7.6),
('HS002','HK2','Hóa học',7.2,7.4,7.5), ('HS002','HK2','Sinh học',7.6,7.8,8.0),
('HS002','HK2','Lịch sử',8.8,9.0,9.2), ('HS002','HK2','Tin học',8.0,8.2,8.5),

('HS003','HK1','Toán học',6.5,6.8,7.0), ('HS003','HK1','Ngữ văn',7.8,8.0,8.1),
('HS003','HK1','Tiếng Anh',7.5,7.6,7.8), ('HS003','HK1','Vật lý',5.8,6.0,6.2),
('HS003','HK1','Hóa học',6.0,6.2,6.0), ('HS003','HK1','Sinh học',7.0,7.2,7.4),
('HS003','HK1','Lịch sử',7.6,7.8,8.0), ('HS003','HK1','Tin học',7.2,7.5,7.6),
('HS003','HK2','Toán học',7.0,7.2,7.4), ('HS003','HK2','Ngữ văn',8.0,8.2,8.4),
('HS003','HK2','Tiếng Anh',7.8,8.0,8.2), ('HS003','HK2','Vật lý',6.4,6.5,6.8),
('HS003','HK2','Hóa học',6.5,6.6,6.8), ('HS003','HK2','Sinh học',7.4,7.5,7.8),
('HS003','HK2','Lịch sử',8.0,8.1,8.2), ('HS003','HK2','Tin học',7.8,8.0,8.0);

INSERT INTO comments (student_code, author_name, author_email, content, rating) VALUES
('HS001', 'Nguyễn Minh Anh', 'hs001@school.edu.vn', 'Em đã kiểm tra đủ điểm 8 môn học kỳ 1 và học kỳ 2, bảng điểm rất rõ ràng.', 5),
('HS002', 'Trần Quốc Bảo', 'hs002@school.edu.vn', 'Nhờ thầy cô xem lại giúp em điểm giữa kỳ môn Vật lý Học kỳ 1 ạ.', 4),
('HS003', 'Lê Thu Hà', 'hs003@school.edu.vn', 'Tra cứu điểm nhanh và dễ xem, em sẽ cố gắng cải thiện môn Hóa học.', 4);

INSERT INTO site_info (info_key, info_value) VALUES
('home_intro', 'Hệ thống Quản lý Điểm Trường Phổ Thông giúp nhà trường cập nhật điểm số minh bạch và hỗ trợ học sinh tra cứu kết quả học tập 8 môn học trên cả Website và ứng dụng di động.'),
('about_intro', 'Hệ thống Quản lý Điểm Trường Phổ Thông hỗ trợ theo dõi điểm Thường xuyên, Giữa kỳ, Cuối kỳ theo học kỳ và tiếp nhận ý kiến phản hồi nhanh chóng.'),
('contact_info', 'Phòng Giáo vụ Trường Phổ Thông | Hotline: (024) 0000 1234 | Email: giaovu@school.edu.vn | Giờ làm việc: Thứ 2 – Thứ 7 (07:30 – 17:00)');

INSERT INTO site_stats (id, total_views) VALUES (1, 0);
