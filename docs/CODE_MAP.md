# Bản Đồ Mã Nguồn & Chỉ Đường Nhanh Khi Bảo Vệ (`CODE_MAP.md`)

> Tra nhanh trong 3 giây: **Thầy hỏi hoặc yêu cầu sửa phần nào → Mở đúng file bên cạnh.**

## 1. Tra nhanh khi thầy yêu cầu sửa

| Thầy yêu cầu xem / sửa phần nào? | Mở đúng file này |
| :--- | :--- |
| Đổi tên hệ thống, thanh menu trên cả 5 trang | `server/views/partials/header.ejs` |
| Đổi chân trang trên cả 5 trang | `server/views/partials/footer.ejs` |
| Đổi màu sắc, cỡ chữ, nút bấm hoặc **3 ngưỡng Responsive (`800px`, `1200px`)** | `server/public/style.css` |
| Sửa nội dung **Trang chủ** hoặc nội dung **Popup quảng cáo 1 phút** | `server/views/index.ejs` |
| Đổi thời gian Popup (`60000` ms) hoặc xem code **Cookie** (`hide_promo_popup`) | `server/public/common.js` |
| Sửa **Trang Đăng nhập** | `server/views/login.ejs` & `server/public/login.js` |
| Sửa **Trang Bảng điểm theo mã** & **Form bình luận / đánh giá** | `server/views/student.ejs` & `server/public/student.js` |
| Sửa **Trang Giới thiệu & Form liên hệ** | `server/views/about.ejs` & `server/public/common.js` |
| Sửa **Trang Quản trị** (tổng view, sửa điểm, sửa nội dung trang, xóa bình luận) | `server/views/admin.ejs` & `server/public/admin.js` |
| Xem/sửa công thức tính điểm hoặc danh sách 8 môn | `server/db.js` |
| Xem/sửa phân quyền `admin`/`user`, mã hóa mật khẩu, chặn xem trộm điểm | `server/auth.js` |
| Xem/sửa đếm tổng lượt xem toàn Website | `server/routes/pages.js` |
| Xem/sửa toàn bộ đường dẫn REST API (`/api/*`) | `server/routes/api.js` |
| Xem/sửa dữ liệu mẫu (tài khoản `admin` & 3 học sinh) | `server/seed.js` |
| Đổi địa chỉ máy chủ khi chạy Mobile trên điện thoại thật | `mobile/api.js` (dòng `SERVER_URL`) |
| Sửa 4 tab của Mobile App | `mobile/App.js` |
| Sửa 4 màn hình Mobile App | `mobile/screens/HomeScreen.js`, `LoginScreen.js`, `StudentScreen.js`, `ContactScreen.js` |

## 2. Danh sách toàn bộ file hiện tại của dự án

| Khu vực | Số file | Chi tiết |
| :--- | :---: | :--- |
| `server/` (lõi + routes) | 7 | `server.js`, `db.js`, `auth.js`, `database.sql`, `seed.js`, `routes/pages.js`, `routes/api.js` |
| `server/views/` | 7 | `partials/header.ejs`, `partials/footer.ejs`, `index.ejs`, `login.ejs`, `student.ejs`, `about.ejs`, `admin.ejs` |
| `server/public/` | 5 | `style.css`, `common.js`, `login.js`, `student.js`, `admin.js` |
| `server/tests/` | 1 | `app.test.js` |
| `mobile/` | 6 | `App.js`, `api.js`, `screens/HomeScreen.js`, `LoginScreen.js`, `StudentScreen.js`, `ContactScreen.js` |
| `docs/` + `README.md` | 4 | `docs/DESIGN.md`, `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md`, `README.md` |
