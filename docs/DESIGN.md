# Thiết Kế Dự Án: Website + Mobile App Quản Lý Điểm Trường Phổ Thông (Bản Tối Giản)

> **Trạng thái:** Đã hoàn thiện & kiểm thử (Bản tối giản — code ngắn, chỉ dùng thẻ & logic cơ bản như bài giảng)
> **Ngày cập nhật:** 2026-12-14
> **Tài liệu nguồn:** `ref/Yeu cau BTL.pdf`, `ref/slides/`, `ref/link_ref.md`

---

## 1. Nguyên tắc cốt lõi

1. **Đạt 100% điểm chính và toàn bộ điểm cộng** trong `ref/Yeu cau BTL.pdf`, không dính án phạt `-10` (100% tự viết, không dùng thư viện UI ngoài, không copy repo tham khảo).
2. **Code cực ngắn, phẳng, chỉ dùng thẻ HTML & logic JS/CSS cơ bản trong slide bài giảng:**
   - Không gắn tên trường cụ thể ngoài đời (dùng tên chung *"Hệ Thống Quản Lý Điểm Trường Phổ Thông"*).
   - Không dùng `aria-*`, `role`, `<svg>/<path>`, `<article>`, `<aside>`, toast phức tạp.
   - Thống nhất 2 vai trò `admin` (Quản trị viên) và `user` (Học sinh): chỉ học sinh mới gửi bình luận/đánh giá trên bảng điểm; `admin` chỉ xem và xóa bình luận trong `/admin`.
   - Trang Quản trị (`/admin`) là 1 trang gọn không có tab thừa, khớp đúng 3 mục đề bài chấm: *(1) Tổng lượt view*, *(2) Cập nhật điểm & nội dung các trang*, *(3) Danh sách & xóa bình luận (Mã HS là nút bấm sang bảng điểm tương ứng)*.
   - Mobile App ẩn hoàn toàn cấu hình IP khỏi giao diện người dùng (chỉnh 1 dòng `SERVER_URL` trong `mobile/api.js` khi cần).

---

## 2. Cấu trúc thư mục tối giản

```text
final_project/
├── ref/                           # Đề bài, link tham khảo & 20 slide .pptx
├── docs/                          # 3 file quản lý gọn: DESIGN.md, PROGRESS_CHECKLIST.md, CODE_MAP.md
├── README.md                      # Hướng dẫn chạy & kịch bản demo bảo vệ
├── server/                        # Backend Express + MySQL + 5 trang Web EJS (19 file code + 1 file test)
│   ├── server.js                  # Khởi động Express, EJS, Session, gắn /api và /
│   ├── db.js                      # Kết nối MySQL, 8 môn cố định, công thức tính ĐTB
│   ├── auth.js                    # Hash mật khẩu (scrypt), JWT, phân quyền & chặn IDOR
│   ├── database.sql               # Tạo CSDL & 6 bảng MySQL
│   ├── seed.js                    # Nạp dữ liệu mẫu (1 admin + 3 học sinh HS001..HS003)
│   ├── routes/
│   │   ├── pages.js               # 5 trang Web EJS & đếm tổng lượt view
│   │   └── api.js                 # Toàn bộ REST API dùng chung cho Web & Mobile
│   ├── views/
│   │   ├── partials/header.ejs    # Menu chung 5 trang
│   │   ├── partials/footer.ejs    # Chân trang chung 5 trang
│   │   ├── index.ejs              # Trang chủ + Popup quảng cáo 1 phút (chỉ nút Đóng + cookie)
│   │   ├── login.ejs              # Trang đăng nhập
│   │   ├── student.ejs            # Trang bảng điểm HK1/HK2 theo mã + bình luận công khai
│   │   ├── about.ejs              # Trang giới thiệu & form gửi liên hệ
│   │   └── admin.ejs              # Trang quản trị 1 trang gọn (view, sửa điểm/nội dung, xóa bình luận)
│   ├── public/
│   │   ├── style.css              # 1 file CSS thuần duy nhất (~115 dòng, 3 ngưỡng 800px & 1200px)
│   │   ├── common.js              # Menu nhỏ, đăng xuất, popup 1 phút + cookie, liên hệ, escapeHtml
│   │   ├── login.js               # Xử lý đăng nhập
│   │   ├── student.js             # Tải điểm HK1/HK2, đổi mã (admin), gửi & hiện bình luận
│   │   └── admin.js               # Tải tổng view, lưu điểm, lưu nội dung trang, xóa bình luận
│   └── tests/app.test.js          # 1 file kiểm thử tổng hợp
└── mobile/                        # Mobile App Expo SDK 58 (6 file code chính)
    ├── App.js                     # 4 tab ứng với 4 màn hình đề bài
    ├── api.js                     # Hằng số SERVER_URL + JWT (expo-secure-store) + fetch
    └── screens/
        ├── HomeScreen.js          # Màn hình chính
        ├── LoginScreen.js         # Màn hình đăng nhập / đăng xuất
        ├── StudentScreen.js       # Màn hình bảng điểm HK1/HK2 + bình luận & đánh giá
        └── ContactScreen.js       # Màn hình giới thiệu & gửi ý kiến liên hệ
```

---

## 3. Cơ sở dữ liệu MySQL (`school_grades_db` — 6 bảng)

1. `students(student_code, full_name, class_name, school_year)`
2. `users(id, username, password_hash, full_name, role, student_code)`
3. `grades(id, student_code, semester, subject_name, tx_score, midterm_score, final_score)` — 8 môn cố định (`Toán học`, `Ngữ văn`, `Tiếng Anh`, `Vật lý`, `Hóa học`, `Sinh học`, `Lịch sử`, `Tin học`), `ĐTB = (tx + 2*midterm + 3*final) / 6`.
4. `comments(id, student_code, author_name, author_email, content, rating, created_at)`
5. `contacts(id, sender_name, email, message, created_at)`
6. `site_info(info_key, info_value)` — lưu `home_intro`, `about_intro`, `contact_info`, `total_views`.
