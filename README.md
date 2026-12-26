# Hệ Thống Quản Lý Điểm Trường Phổ Thông (Website + Mobile App)

Dự án gồm **Website (Express + HTML/CSS/JS thuần + MySQL)** và **Mobile App (React Native — Expo Go SDK 58)** viết ngắn gọn, dễ đọc từng dòng, bám sát 100% yêu cầu trong `ref/Yeu cau BTL.pdf` và kiến thức trong bộ slide `ref/slides/`.

> **Khi bảo vệ với thầy:** Mở [docs/CODE_MAP.md](docs/CODE_MAP.md) để tra nhanh *"muốn sửa chỗ nào → mở đúng file nào"*.

---

## 1. Hướng dẫn chạy Website & API (`server/`)

*(Nếu chạy trên máy mới chưa cài gì thì chạy thêm `npm install` và `npm run seed` 1 lần đầu tiên; trên máy hiện tại đã cài sẵn nên chỉ cần `npm start`.)*

```powershell
cd server
npm install          # Chỉ cần chạy 1 lần ở máy mới
npm run seed         # Tạo bảng MySQL + nạp dữ liệu mẫu (1 lần đầu)
npm start            # Chạy server tại http://localhost:3000
```

*(Nếu máy khác có mật khẩu MySQL khác `12345`, chỉ cần sửa dòng `password` trong `server/db.js` và `server/seed.js`.)*

### Tài khoản mẫu
- **Quản trị viên (`admin`):** `admin` / `Admin@123`
- **Học sinh (`user`):** `HS001`, `HS002`, `HS003` / `123456`

---

## 2. Hướng dẫn chạy Mobile App (`mobile/` — Expo Go SDK 58)

Giữ mở terminal đang chạy `server` (`npm start` ở cổng `3000`), sau đó mở **terminal thứ 2**:

```powershell
cd mobile
npm install          # Chỉ cần chạy 1 lần ở máy mới
npx expo start
```

- **Chạy trên Máy ảo Android (Android Emulator):** Mở máy ảo Android rồi bấm phím **`a`** (mặc định `SERVER_URL = http://10.0.2.2:3000` tự nối tới máy tính).
- **Chạy trên Điện thoại thật (Expo Go bản mới nhất — SDK 58):**
  1. Gõ `ipconfig` trên máy tính để xem địa chỉ IPv4 Wi-Fi (ví dụ `192.168.1.15`).
  2. Mở `mobile/api.js`, sửa dòng `SERVER_URL` thành `'http://192.168.1.15:3000'`.
  3. Quét mã QR trong terminal bằng app **Expo Go** (điện thoại và máy tính dùng chung Wi-Fi).

---

## 3. Kịch bản Demo Bảo Vệ (Đủ 100% Rubric)

1. **Trang chủ (`/`):** Kéo cửa sổ trình duyệt qua mốc `1200px` và `800px` để xem bố cục đổi 3 cột → 2 cột → 1 cột + nút Menu. Chờ 1 phút hiện popup quảng cáo → bấm **Đóng** → mở DevTools Cookies thấy `hide_promo_popup=true`, tải lại không hiện nữa.
2. **Giới thiệu & Liên hệ (`/about`):** Điền form gửi ý kiến liên hệ → lưu vào bảng `contacts` trong MySQL.
3. **Học sinh (`HS001` / `123456`):** Xem bảng điểm 8 môn `HK1`/`HK2` tại `/student/HS001`; thử đổi URL sang `/student/HS002` bị chặn `403`; gửi bình luận & đánh giá 1–5 sao → hiển thị công khai ngay bên dưới.
4. **Quản trị viên (`admin` / `Admin@123`):** Vào `/admin` xem **Tổng lượt xem toàn Website**, cập nhật điểm môn học, cập nhật nội dung Trang chủ & Giới thiệu, bấm trực tiếp vào nút **Mã HS (`HS001`–`HS003`)** trong danh sách bình luận để xem bảng điểm tương ứng, và bấm **Xóa** bình luận.
5. **Mobile App (Expo Go):** Mở đủ 4 tab (`Trang chủ`, `Bảng điểm`, `Liên hệ`, `Tài khoản`) — đăng nhập `HS001` gửi bình luận/liên hệ trên App → tải lại Website thấy đồng bộ ngay lập tức!
