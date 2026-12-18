# Thiết Kế Dự Án: Website + Mobile App Quản Lý Điểm Trường Phổ Thông

> **Trạng thái:** Đã hoàn thiện & kiểm thử (HTML/CSS/JS thuần, không dùng EJS, code viết từng dòng đơn giản)
> **Ngày cập nhật:** 2026-12-18
> **Tài liệu nguồn:** `ref/Yeu cau BTL.pdf`, `ref/slides/`, `ref/link_ref.md`

---

## 1. Nguyên tắc thiết kế

1. **Đạt 100% điểm chính và toàn bộ điểm cộng** trong `ref/Yeu cau BTL.pdf`, không dùng thư viện UI ngoài và không copy repo tham khảo (tránh phạt `-10`).
2. **Ít file nhất & cực kỳ dễ đọc (giống phong cách slide bài giảng):**
   - Dùng **5 file `.html` thuần** trong `server/public/` (không dùng EJS, không thẻ `<% ... %>`).
   - Chỉ dùng thẻ HTML cơ bản (`div`, `header`, `nav`, `main`, `section`, `footer`, `h1`–`h3`, `p`, `a`, `table`, `form`, `input`, `select`, `textarea`, `button`…).
   - Code JS viết từng bước rõ ràng (`for`, `if / else`), không viết gộp nhiều hàm/toán tử phức tạp trong 1 dòng.
3. **Bảo mật thật ở Backend (đúng Slide 54–58, 85, 88 bài `05` và Slide 16–19 bài `11`):**
   - Mật khẩu mã hóa SHA-256 (`crypto.createHash('sha256')` / MySQL `SHA2`); phân biệt 2 vai trò `admin` và `user` bằng **Session** (Web) + **JWT trong `expo-secure-store`** (Mobile); chặn xem trộm điểm bạn khác (IDOR).

---

## 2. Cấu trúc thư mục dự án (15 file code ở `server/` + 6 file code ở `mobile/`)

```text
final_project/
├── ref/                           # Đề bài, link tham khảo & 20 slide .pptx
├── docs/                          # 3 file quản lý: DESIGN.md, PROGRESS_CHECKLIST.md, CODE_MAP.md
├── README.md                      # Hướng dẫn chạy & kịch bản demo bảo vệ
├── server/                        # Backend Express + MySQL + 5 trang HTML thuần (15 file code + 1 file test)
│   ├── server.js                  # Chạy Express, Session, phục vụ 5 trang HTML (có đếm view + check quyền) & gắn /api
│   ├── db.js                      # Kết nối MySQL, 8 môn cố định, hàm tính ĐTB & xếp loại
│   ├── auth.js                    # Băm mật khẩu (SHA-256), JWT, phân quyền & chặn IDOR
│   ├── database.sql               # Tạo CSDL, 7 bảng MySQL & sẵn dữ liệu mẫu
│   ├── seed.js                    # Chạy database.sql (25 dòng gọn)
│   ├── routes/api.js              # Toàn bộ REST API (/api/*) dùng chung cho Web & Mobile
│   ├── public/
│   │   ├── index.html             # 1. Trang chủ + Popup quảng cáo 1 phút (chỉ nút Đóng + cookie)
│   │   ├── login.html             # 2. Trang đăng nhập
│   │   ├── student.html           # 3. Trang bảng điểm HK1/HK2 theo mã + bình luận công khai
│   │   ├── about.html             # 4. Trang giới thiệu & form gửi liên hệ
│   │   ├── admin.html             # 5. Trang quản trị 1 trang gọn (tổng view, sửa điểm/nội dung, xóa bình luận)
│   │   ├── style.css              # 1 file CSS thuần (~105 dòng, 3 ngưỡng 800px & 1200px)
│   │   ├── common.js              # Vẽ menu, đăng xuất, popup 1 phút + cookie, liên hệ, escapeHtml
│   │   ├── login.js               # Xử lý đăng nhập
│   │   ├── student.js             # Tải điểm HK1/HK2, ẩn/hiện form theo vai trò, gửi & hiện bình luận
│   │   └── admin.js               # Tải tổng view, lưu điểm, lưu nội dung trang, xóa bình luận
│   └── tests/app.test.js          # 1 file kiểm thử tự động tổng hợp
└── mobile/                        # Mobile App Expo SDK 58 (6 file code chính)
    ├── App.js                     # 4 tab ứng với 4 màn hình đề bài
    ├── api.js                     # Hằng số SERVER_URL + JWT (expo-secure-store) + fetch
    └── screens/
        ├── HomeScreen.js          # Màn hình chính
        ├── LoginScreen.js         # Màn hình đăng nhập / đăng xuất
        ├── StudentScreen.js       # Màn hình bảng điểm HK1/HK2 + bình luận & đánh giá
        └── ContactScreen.js       # Màn hình giới thiệu & gửi ý kiến liên hệ
```
