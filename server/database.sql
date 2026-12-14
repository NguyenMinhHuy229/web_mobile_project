-- =====================================================================
-- Co so du lieu: He thong Quan ly Diem Truong Pho Thong (MySQL 8.0)
-- 6 bang gon gang, ho tro tieng Viet UTF-8 (utf8mb4)
-- =====================================================================

DROP DATABASE IF EXISTS school_grades_db;
CREATE DATABASE school_grades_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE school_grades_db;

-- 1. Ho so hoc sinh
CREATE TABLE students (
  student_code VARCHAR(20) PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  class_name VARCHAR(20) NOT NULL,
  school_year VARCHAR(20) NOT NULL DEFAULT '2026-2027'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tai khoan dang nhap (phan biet 2 vai tro: admin, user)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  student_code VARCHAR(20) NULL UNIQUE,
  FOREIGN KEY (student_code) REFERENCES students(student_code) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Bang diem theo hoc ky (HK1, HK2) va 8 mon pho thong co dinh
CREATE TABLE grades (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_code VARCHAR(20) NOT NULL,
  semester ENUM('HK1', 'HK2') NOT NULL,
  subject_name VARCHAR(80) NOT NULL,
  tx_score DECIMAL(4,2) NOT NULL,
  midterm_score DECIMAL(4,2) NOT NULL,
  final_score DECIMAL(4,2) NOT NULL,
  UNIQUE KEY uq_grade (student_code, semester, subject_name),
  FOREIGN KEY (student_code) REFERENCES students(student_code) ON DELETE CASCADE,
  CHECK (tx_score BETWEEN 0 AND 10 AND midterm_score BETWEEN 0 AND 10 AND final_score BETWEEN 0 AND 10)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Binh luan & danh gia cong khai theo ma hoc sinh
CREATE TABLE comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_code VARCHAR(20) NOT NULL,
  author_name VARCHAR(100) NOT NULL,
  author_email VARCHAR(120) NOT NULL,
  content TEXT NOT NULL,
  rating TINYINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_code) REFERENCES students(student_code) ON DELETE CASCADE,
  CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Y kien & lien he gui tu trang Gioi thieu/Lien he va Mobile App
CREATE TABLE contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sender_name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Noi dung cac trang va tong luot xem toan Website
CREATE TABLE site_info (
  info_key VARCHAR(50) PRIMARY KEY,
  info_value TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
