# Cổng Quản Lý Điểm Trường Phổ Thông (THPT Chu Văn An) — Website + Mobile App

Hệ thống **Website (Express + EJS + MySQL)** và **Ứng dụng Di động (React Native Expo Go SDK 58)** quản lý điểm trường phổ thông, xây dựng bám sát 100% yêu cầu trong `ref/Yeu cau BTL.pdf` và tài liệu bài giảng trong `ref/slides/`.

---

## 1. Cấu trúc thư mục dự án

```text
final_project/
├── docs/       # Thiết kế (DESIGN.md), tiến độ (PROGRESS_CHECKLIST.md), chỉ đường sửa file khi bảo vệ (CODE_MAP.md)
├── ref/        # Đề bài (Yeu cau BTL.pdf), link tham khảo, 20 bộ slide bài giảng
├── server/     # Backend Express + MySQL + 5 trang Website (EJS + CSS/JS thuần)
└── mobile/     # Mobile App React Native (Expo SDK 58) — 6 file code gọn
```

> **Mẹo khi bảo vệ với thầy:** Mở [docs/CODE_MAP.md](docs/CODE_MAP.md) để tra nhanh trong 3 giây *"muốn sửa chỗ nào → mở đúng file nào"*.

---

## 2. Hướng dẫn chạy Website & API (`server/`)

### Yêu cầu
- Node.js (đã kiểm chứng trên `v24.22.1`)
- MySQL 8.0 (`MySQL80` đang chạy trên cổng `3306`)

### Các bước chạy
```powershell
cd server
npm install
# Sao chep .env.example thanh .env va dien DB_PASSWORD cua MySQL root (may hien tai da co san server/.env)
npm run seed
npm start
```
Mở trình duyệt tại: **http://localhost:3000**

### Chạy kiểm thử tự động
```powershell
cd server
npm test
```

### Tài khoản mẫu dùng thử
- **Quản trị viên (`admin`):** `admin` / `Admin@123`
- **Học sinh (`user`):** `HS001`, `HS002`, `HS003` / `123456`

---

## 3. Hướng dẫn chạy Mobile App (`mobile/` — Expo Go SDK 58)

Đảm bảo `server` đang chạy (`npm start` ở cổng `3000`), sau đó mở một terminal khác:

```powershell
cd mobile
npm install
npx expo start
```

- **Chạy trên Máy ảo Android (Android Emulator — ví dụ `Medium_Phone`):**
  1. Mở máy ảo Android trước, rồi nhấn phím **`a`** trong terminal Expo.
  2. Địa chỉ máy chủ mặc định là `http://10.0.2.2:3000` (tự nối thẳng tới `localhost:3000` của máy tính).
- **Chạy trên Điện thoại thật (Expo Go bản mới nhất — SDK 58):**
  1. Điện thoại và máy tính nối cùng mạng Wi-Fi; quét mã QR hiện trong terminal bằng app **Expo Go**.
  2. Xem IP Wi-Fi của máy tính bằng lệnh `ipconfig` (dòng IPv4, ví dụ `192.168.1.15`).
  3. Trên **Màn hình chính** của App → mục **Cấu Hình Địa Chỉ Máy Chủ** → nhập `http://192.168.1.15:3000` → bấm **Lưu & Kiểm Tra Kết Nối**.

---

## 4. Kịch bản Demo Bảo Vệ 5 Phút (Đủ 100% Rubric)

1. **Trang chủ (`/`):**
   - Kéo co giãn cửa sổ trình duyệt qua mốc `1200px` và `800px` để thầy xem 3 bố cục (4 cột → 2 cột → 1 cột + menu hamburger).
   - Chờ **1 phút (60 giây)** thấy popup quảng cáo *Bộ Đồng phục & Sổ tay ôn thi* xuất hiện → bấm **Đóng & Không hiện lại** → mở DevTools → Cookies thấy `hide_promo_popup=true` → tải lại trang popup không hiện nữa.
2. **Trang giới thiệu & liên hệ (`/about`):**
   - Điền form gửi ý kiến liên hệ → hiện thông báo thành công, lưu vào MySQL.
3. **Đăng nhập học sinh (`HS001` / `123456`) & Bảo mật IDOR:**
   - Tự chuyển sang `/student/HS001`, đổi tab Học kỳ 1 / Học kỳ 2 / Cả năm xem bảng điểm 8 môn.
   - Thử đổi URL thành `/student/HS002` → Server chặn trả **403 Không có quyền**.
   - Điền form **Phản hồi / Phúc khảo & Đánh giá** (4 trường: tên, email, 1–5 sao, nội dung) → gửi xong hiển thị công khai ngay bên dưới.
4. **Đăng nhập Quản trị viên (`admin` / `Admin@123`) → Trang quản trị (`/admin`):**
   - Thấy **Tổng lượt xem toàn Website** tăng tự động.
   - Tab **Học sinh:** bấm **Xem trang** của `HS001`, `HS002`, `HS003` (nội dung đổi theo mã) hoặc thêm/sửa/xóa học sinh (tự tạo tài khoản đăng nhập).
   - Tab **Nhập / Sửa điểm:** cập nhật điểm 3 cột cho 1 môn → mở lại trang học sinh thấy điểm cập nhật ngay.
   - Tab **Cập nhật nội dung trang:** sửa lời giới thiệu Trang chủ / Giới thiệu → tải lại `/` hoặc `/about` thấy cập nhật ngay.
   - Tab **Quản lý bình luận:** xem danh sách và bấm **Xóa** bình luận (và tab **Ý kiến liên hệ** xem/xóa tin nhắn vừa gửi).
5. **Mobile App (Expo Go):**
   - Mở 4 tab (**Trang chủ**, **Bảng điểm**, **Liên hệ**, **Tài khoản**).
   - Đăng nhập `HS001` hoặc `admin` → xem bảng điểm (chuyển mã nếu `admin`) → gửi bình luận & chấm sao trên App → quay lại Website tải lại thấy bình luận đồng bộ ngay!
   - Gửi ý kiến ở tab **Liên hệ** → quay lại Website `/admin` thấy tin nhắn mới ngay!
