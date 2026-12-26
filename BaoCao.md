# Báo Cáo Tóm Tắt Bài Tập Lớn — Hệ Thống Quản Lý Điểm Trường Phổ Thông

## 1. Các Chức Năng

- **Website (Node.js + Express + MySQL + HTML/CSS/JS thuần):**
  - **Trang chủ (`/`):** Hiển thị giới thiệu từ MySQL, quy chế tính điểm, 8 môn học, hướng dẫn tra cứu; hiện **Popup quảng cáo sau 1 phút** và lưu **Cookie** không hiện lại khi đóng.
  - **Đăng nhập / Đăng xuất (`/login`):** Xác thực tài khoản (`SHA-256` + `express-session`), phân quyền rõ `admin` và `user`.
  - **Bảng điểm theo mã học sinh (`/student/:code`):** Xem điểm 8 môn theo `HK1`/`HK2`, tự tính ĐTB & xếp loại; chống xem trộm điểm học sinh khác; có **Form bình luận & đánh giá 1–5 sao** hiển thị công khai.
  - **Giới thiệu & Liên hệ (`/about`):** Hiển thị thông tin giới thiệu, liên hệ và **Form gửi ý kiến** lưu vào MySQL.
  - **Trang Quản trị (`/admin` — chỉ `admin`):** Xem **tổng lượt view toàn Website**, cập nhật điểm môn học, cập nhật nội dung các trang, xem danh sách và xóa bình luận người dùng.
  - **Giao diện Responsive:** Tự viết CSS thuần theo 3 ngưỡng màn hình (`> 1200px`, `800px – 1200px`, `< 800px` kèm nút thu gọn Menu).
- **Mobile App (React Native — Expo Go SDK 58):**
  - Giao tiếp với Website qua **API (`/api/*`)** và xác thực bằng **JWT**.
  - Gồm 4 màn hình: **Trang chủ**, **Bảng điểm & Bình luận**, **Ý kiến & Liên hệ**, **Đăng nhập / Tài khoản**.

## 2. Mức Độ Hoàn Thiện

- **100%** (Hoàn thành đầy đủ tất cả các yêu cầu của Website và Mobile App trong bảng chấm `Yeu cau BTL.pdf`, không sử dụng thư viện UI bên ngoài).

## 3. Phân Công Nhiệm Vụ Của Từng Thành Viên

| STT | Họ và Tên                     |     MSSV     | Nhiệm vụ chính                                                                                                                                                                                           | Đóng góp |
| :-: | :------------------------------- | :----------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------: |
|  1  | **Nguyễn Minh Huy**       | `20233852` | Thiết kế CSDL MySQL (`database.sql`, `seed.js`), xây dựng Backend (`server.js`, `db.js`), xác thực & phân quyền Session/JWT (`auth.js`) và hệ thống API (`routes/api.js`).          |     33%     |
|  2  | **Phạm Danh Tuấn Dũng** | `20233844` | **Thành viên:** Xây dựng 5 trang HTML  (`index`, `login`, `student`, `about`, `admin`), viết CSS + Responsive   (`style.css`), xử lý JS trình duyệt, Popup 1 phút & Cookie. |     33%     |
|  3  | **Vũ Đức Minh**         | `20233868` | **Thành viên:** Xây dựng ứng dụng Mobile App (`App.js`, `api.js` và 4 màn hình), tích hợp gọi API + JWT, kiểm thử đồng bộ Web/Mobile và viết báo cáo.                        |     33%     |

## 4. Hướng Dẫn Cài Đặt Và Sử Dụng

### Yêu cầu môi trường

- **Node.js** (v18 trở lên) và **MySQL Server** (cổng `3306`).
- **Android Emulator** hoặc điện thoại thật đã cài **Expo Go** (SDK 58).

### Bước 1 — Chạy Website & API Server (`server/`)

1. Mở `server/db.js` và `server/seed.js`, kiểm tra dòng `password` cho khớp mật khẩu MySQL `root` trên máy (mặc định `'12345'`).
2. Chạy các lệnh sau trong terminal:
   ```powershell
   cd server
   npm install
   npm run seed   # Tạo database school_grades_db và nạp dữ liệu mẫu từ database.sql
   npm start      # Chạy Website & API tại http://localhost:3000
   ```
3. Mở trình duyệt truy cập **`http://localhost:3000`**.

### Bước 2 — Chạy Mobile App (`mobile/`)

Mở terminal thứ 2 (giữ nguyên terminal `server` đang chạy):

```powershell
cd mobile
npm install
npx expo start
```

- **Máy ảo Android:** Mở sẵn máy ảo rồi bấm phím **`a`**.
- **Điện thoại thật:** Nối chung Wi-Fi (hoặc phát 4G từ điện thoại cho laptop), mở app **Expo Go** quét mã QR hiện trong terminal (`mobile/api.js` tự động nhận IP máy tính).

### Tài khoản mẫu

- **Quản trị viên (`admin`):** `admin` / `Admin@123`
- **Học sinh (`user`):** `HS001`, `HS002`, `HS003` / `123456`
