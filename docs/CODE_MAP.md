# Bản Đồ Mã Nguồn & Chỉ Đường Nhanh Khi Bảo Vệ (`CODE_MAP.md`)

> File này phục vụ 2 mục đích:
> 1. **Cho bạn khi đi bảo vệ với thầy:** Thầy hỏi tính năng nào hay yêu cầu sửa phần nào trên giao diện → tra bảng bên dưới để mở trúng file ngay trong 3 giây.
> 2. **Cho AI Agent khi tiếp tục sau gián đoạn:** Biết chính xác file nào đã tạo/sửa ở checkpoint nào.

---

## 1. Tra nhanh khi thầy yêu cầu sửa (Dành cho bạn lúc bảo vệ)

| Thầy hỏi / yêu cầu sửa phần nào? | Mở đúng file này | Vị trí cần tìm trong file |
| :--- | :--- | :--- |
| Đổi tên trường, menu trên đầu cả 5 trang | `server/views/partials/header.ejs` | Thẻ `<header>` / `<nav>` |
| Đổi chữ ở chân trang cả 5 trang | `server/views/partials/footer.ejs` | Thẻ `<footer>` |
| Đổi màu sắc toàn web, font chữ, nút bấm | `server/public/style.css` | Mục `/* 1. BIẾN MÀU & CHUNG */` (`:root`) |
| Sửa bố cục co giãn 3 ngưỡng `800px`, `1200px` | `server/public/style.css` | Cuối file: `@media (max-width: 1200px)` và `@media (max-width: 800px)` |
| Sửa nội dung hoặc hình sản phẩm trong Popup 1 phút | `server/views/index.ejs` | Khối `#promo-popup` |
| Đổi thời gian hiện Popup (60 giây → 5 giây để demo nhanh) hoặc xem code Cookie | `server/public/common.js` | Hằng số `POPUP_DELAY_MS = 60000` & hàm `setCookie`/`getCookie` |
| Sửa giao diện Trang chủ | `server/views/index.ejs` | Các thẻ `<section>` |
| Sửa giao diện Trang đăng nhập | `server/views/login.ejs` & `server/public/login.js` | Form `#login-form` |
| Sửa giao diện Bảng điểm theo mã HS & Form bình luận/đánh giá | `server/views/student.ejs` & `server/public/student.js` | Bảng `#grade-table`, form `#comment-form` |
| Sửa công thức tính điểm trung bình hoặc xếp loại | `server/db.js` | Hàm `calcSubjectAvg` & `classifyAverage` |
| Sửa danh sách 8 môn học cố định | `server/db.js` | Mảng `FIXED_SUBJECTS` |
| Sửa Trang giới thiệu & Form liên hệ | `server/views/about.ejs` & `server/public/common.js` | Form `#contact-form` |
| Sửa Trang quản trị (tổng view, thêm/sửa HS, nhập điểm, sửa nội dung, xóa bình luận) | `server/views/admin.ejs` & `server/public/admin.js` | Các tab `#students-section`, `#grades-section`, `#content-section`, `#comments-section` |
| Xem code kiểm tra đăng nhập, phân quyền `admin`/`user`, chặn xem trộm điểm | `server/auth.js` | Hàm `requireAuth`, `requireAdmin`, `requireStudentAccess` |
| Xem code đếm tổng lượt xem toàn Website | `server/routes/pages.js` | Middleware `countPageView` |
| Xem/sửa dữ liệu mẫu (tài khoản & 3 học sinh mẫu) | `server/seed.js` | Mảng dữ liệu mẫu đầu file |
| Sửa địa chỉ máy chủ mặc định cho App điện thoại | `mobile/api.js` | Hằng số `DEFAULT_SERVER_URL` |
| Sửa thanh chuyển 4 tab của App điện thoại | `mobile/App.js` | `Tab.Navigator` |
| Sửa giao diện Màn hình chính (App) | `mobile/screens/HomeScreen.js` | Component `HomeScreen` + `styles` cuối file |
| Sửa giao diện Màn hình đăng nhập (App) | `mobile/screens/LoginScreen.js` | Component `LoginScreen` + `styles` cuối file |
| Sửa giao diện Màn hình bảng điểm & bình luận (App) | `mobile/screens/StudentScreen.js` | Component `StudentScreen` + `styles` cuối file |
| Sửa giao diện Màn hình giới thiệu & liên hệ (App) | `mobile/screens/ContactScreen.js` | Component `ContactScreen` + `styles` cuối file |

---

## 2. Ánh xạ Checkpoint ↔ File đã tạo / sửa (Cập nhật tự động sau mỗi CP)

| Checkpoint | Trạng thái | Các file thuộc Checkpoint | Ghi chú thay đổi |
| :---: | :---: | :--- | :--- |
| Pre-CP0 | ✅ Đã xong | `ref/slides/*.pptx`, `ref/Yeu cau BTL.pdf`, `docs/DESIGN.md`, `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md` | Sắp xếp thư mục, chốt thiết kế & lập kế hoạch |
| **CP0** | ✅ Đã xong | `.gitignore`, `server/package.json`, `server/.env.example`, `server/.env` | Khởi tạo Git nhánh `feat/school-grade-portal` & cài gói server |
| **CP1** | ✅ Đã xong | `server/database.sql`, `server/db.js`, `server/auth.js`, `server/seed.js`, `server/tests/cp1-db-auth.test.js` | CSDL 6 bảng, kết nối, xác thực & dữ liệu mẫu (4/4 test PASS) |
| **CP2** | ✅ Đã xong | `server/server.js`, `server/routes/api.js`, `server/routes/admin.js`, `server/tests/cp2-api.test.js` | Máy chủ Express + toàn bộ REST API thống nhất (8/8 test PASS) |
| **CP3** | ✅ Đã xong | `server/routes/pages.js`, `server/views/partials/*`, `server/views/index.ejs`, `server/views/about.ejs`, `server/public/style.css`, `server/public/common.js`, `server/tests/cp3-web-public.test.js` | Khung EJS, CSS 3 ngưỡng, Trang chủ + Popup Cookie, Giới thiệu/Liên hệ (11/11 test PASS) |
| **CP4** | ✅ Đã xong | `server/views/login.ejs`, `server/views/student.ejs`, `server/public/login.js`, `server/public/student.js`, `server/tests/cp4-web-student.test.js` | Trang Đăng nhập & Trang Bảng điểm theo mã + Bình luận (14/14 test PASS) |
| **CP5** | ✅ Đã xong | `server/views/admin.ejs`, `server/public/admin.js`, `server/tests/cp5-web-admin.test.js` | Trang Quản trị đầy đủ 3 mục điểm cộng (15/15 test PASS) |
| **CP6** | ✅ Đã xong | `mobile/package.json`, `mobile/app.json`, `mobile/App.js`, `mobile/api.js`, `mobile/screens/HomeScreen.js`, `mobile/screens/LoginScreen.js`, `mobile/screens/StudentScreen.js`, `mobile/screens/ContactScreen.js` | Mobile App React Native Expo SDK 58 (bundle Android 856 modules PASS) |
| **CP7** | ✅ Đã xong | `README.md`, `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md` + bản vá review (`server.js`, `routes/api.js`, `routes/admin.js`, `mobile/screens/StudentScreen.js`, `mobile/screens/ContactScreen.js`) | Kiểm thử tích hợp 16/16 PASS, bundle Android PASS, rà soát 100% Rubric & Reviewer độc lập |
