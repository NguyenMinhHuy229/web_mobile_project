# Bản Đồ Mã Nguồn & Chỉ Đường Nhanh Khi Bảo Vệ (`CODE_MAP.md`)

> Tra nhanh trong 3 giây: **Thầy hỏi hoặc yêu cầu sửa phần nào → Mở đúng file bên cạnh.**

## 1. Tra nhanh khi thầy yêu cầu sửa

| Thầy yêu cầu xem / sửa phần nào? | Mở đúng file này |
| :--- | :--- |
| Đổi màu sắc, cỡ chữ, nút bấm hoặc **3 ngưỡng Responsive (`800px`, `1200px`)** | `server/public/style.css` |
| Đổi thanh menu chung hoặc thời gian Popup (`60000` ms) / code **Cookie** | `server/public/common.js` |
| Sửa giao diện **Trang chủ** hoặc nội dung **Popup quảng cáo 1 phút** | `server/public/index.html` |
| Sửa **Trang Đăng nhập** | `server/public/login.html` & `server/public/login.js` |
| Sửa **Trang Bảng điểm theo mã** & **Form bình luận / đánh giá** | `server/public/student.html` & `server/public/student.js` |
| Sửa **Trang Giới thiệu & Form liên hệ** | `server/public/about.html` & `server/public/common.js` |
| Sửa **Trang Quản trị** (tổng view, sửa điểm, sửa nội dung trang, xóa bình luận) | `server/public/admin.html` & `server/public/admin.js` |
| Xem/sửa công thức tính điểm hoặc danh sách 8 môn | `server/db.js` |
| Xem/sửa phân quyền `admin`/`user`, mã hóa mật khẩu, JWT, chặn xem trộm điểm | `server/auth.js` |
| Xem/sửa đếm tổng lượt xem toàn Website & định tuyến 5 trang HTML | `server/server.js` |
| Xem/sửa toàn bộ đường dẫn REST API (`/api/*`) | `server/routes/api.js` |
| Xem/sửa dữ liệu mẫu (tài khoản `admin` & 3 học sinh) | `server/seed.js` |
| Đổi địa chỉ máy chủ khi chạy Mobile trên điện thoại thật | `mobile/api.js` (dòng `SERVER_URL`) |
| Sửa 4 tab của Mobile App | `mobile/App.js` |
| Sửa 4 màn hình Mobile App | `mobile/screens/HomeScreen.js`, `LoginScreen.js`, `StudentScreen.js`, `ContactScreen.js` |

## 2. Tổng số file code của dự án

| Khu vực | Số file | Chi tiết |
| :--- | :---: | :--- |
| `server/` (lõi + API) | 6 | `server.js`, `db.js`, `auth.js`, `database.sql`, `seed.js`, `routes/api.js` |
| `server/public/` (Web thuần) | 10 | `index.html`, `login.html`, `student.html`, `about.html`, `admin.html`, `style.css`, `common.js`, `login.js`, `student.js`, `admin.js` |
| `server/tests/` | 1 | `app.test.js` |
| `mobile/` | 6 | `App.js`, `api.js`, `screens/HomeScreen.js`, `LoginScreen.js`, `StudentScreen.js`, `ContactScreen.js` |
| `docs/` + `README.md` | 4 | `docs/DESIGN.md`, `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md`, `README.md` |
