const express = require('express');
const { pool } = require('../db');

const router = express.Router();

// Middleware dem tong luot xem toan Website (chi tang khi mo cac trang HTML)
async function countPageView(req, res, next) {
  try {
    await pool.query(
      `INSERT INTO site_info (info_key, info_value) VALUES ('total_views', '1')
       ON DUPLICATE KEY UPDATE info_value = CAST(CAST(info_value AS UNSIGNED) + 1 AS CHAR)`
    );
  } catch (err) {
    // Khong chan hien thi trang neu dem view loi tam thoi
  }
  return next();
}

// Ham tien ich lay noi dung trang tu bang site_info
async function loadSiteInfo() {
  const [rows] = await pool.query(
    "SELECT info_key, info_value FROM site_info WHERE info_key IN ('home_intro', 'about_intro', 'contact_info', 'total_views')"
  );
  const info = { home_intro: '', about_intro: '', contact_info: '', total_views: '0' };
  for (const r of rows) {
    info[r.info_key] = r.info_value;
  }
  return info;
}

// 1. Trang chu (/)
router.get('/', countPageView, async (req, res) => {
  try {
    const info = await loadSiteInfo();
    const [[sRow]] = await pool.query('SELECT COUNT(*) AS c FROM students');
    const [[cRow]] = await pool.query('SELECT COUNT(*) AS c FROM comments');
    return res.render('index', {
      title: 'Trang chủ — Cổng Quản Lý Điểm THPT Chu Văn An',
      activePage: 'home',
      user: req.user || null,
      info,
      studentCount: sRow.c,
      commentCount: cRow.c,
    });
  } catch (err) {
    return res.status(500).send('Lỗi máy chủ khi tải Trang chủ.');
  }
});

// 2. Trang gioi thieu & thong tin lien he (/about)
router.get('/about', countPageView, async (req, res) => {
  try {
    const info = await loadSiteInfo();
    return res.render('about', {
      title: 'Giới thiệu & Liên hệ — THPT Chu Văn An',
      activePage: 'about',
      user: req.user || null,
      info,
    });
  } catch (err) {
    return res.status(500).send('Lỗi máy chủ khi tải trang Giới thiệu.');
  }
});

module.exports = { router, countPageView, loadSiteInfo };
