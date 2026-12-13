-- =====================================================================
-- Co so du lieu: He thong Quan ly Diem Truong Pho Thong (THPT Chu Van An)
-- 6 bang gon gang, ho tro UTF-8 tieng Viet (utf8mb4_unicode_ci)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS school_grades_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE school_grades_db;

-- 1. Ho so hoc sinh
CREATE TABLE IF NOT EXISTS students (
  student_code VARCHAR(20) PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  class_name VARCHAR(20) NOT NULL,
  school_year VARCHAR(20) NOT NULL DEFAULT '2026-2027',
  teacher_note TEXT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tai khoan dang nhap (phan biet 2 vai tro: admin, user)
-- Xoa hoc sinh -> tu dong xoa tai khoan gan voi hoc sinh do (ON DELETE CASCADE)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  student_code VARCHAR(20) NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_student
    FOREIGN KEY (student_code) REFERENCES students(student_code)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Bang diem theo hoc ky (HK1, HK2) va 8 mon pho thong co dinh
CREATE TABLE IF NOT EXISTS grades (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_code VARCHAR(20) NOT NULL,
  semester ENUM('HK1', 'HK2') NOT NULL,
  subject_name VARCHAR(80) NOT NULL,
  tx_score DECIMAL(4,2) NOT NULL,
  midterm_score DECIMAL(4,2) NOT NULL,
  final_score DECIMAL(4,2) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_sem_subject (student_code, semester, subject_name),
  CONSTRAINT fk_grades_student
    FOREIGN KEY (student_code) REFERENCES students(student_code)
    ON DELETE CASCADE,
  CONSTRAINT chk_grades_range CHECK (
    tx_score >= 0 AND tx_score <= 10 AND
    midterm_score >= 0 AND midterm_score <= 10 AND
    final_score >= 0 AND final_score <= 10
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Binh luan & danh gia cong khai theo tung ma hoc sinh
CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_code VARCHAR(20) NOT NULL,
  author_name VARCHAR(100) NOT NULL,
  author_email VARCHAR(120) NOT NULL,
  content TEXT NOT NULL,
  rating TINYINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_student
    FOREIGN KEY (student_code) REFERENCES students(student_code)
    ON DELETE CASCADE,
  CONSTRAINT chk_comments_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Y kien & lien he gui tu trang Gioi thieu/Lien he va Mobile App
CREATE TABLE IF NOT EXISTS contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sender_name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Thong tin noi dung cac trang va tong luot xem toan Website
CREATE TABLE IF NOT EXISTS site_info (
  info_key VARCHAR(50) PRIMARY KEY,
  info_value TEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
