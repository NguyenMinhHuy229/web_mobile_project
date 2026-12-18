# Trạng Thái & Danh Sách Kiểm Tra Dự Án (`PROGRESS_CHECKLIST.md`)

## RESUME HEADER

- **Active Checkpoint:** `COMPLETED (HTML Thuần — Code Đơn Giản Từng Dòng)`
- **Status:** `COMPLETED`
- **Last Verified Step:** Đã bỏ hoàn toàn EJS (chuyển sang 5 file `.html` thuần trong `server/public/`), viết lại toàn bộ JS/Node theo kiểu mỗi dòng 1 việc đơn giản (`for`, `if/else`), vẫn giữ bảo mật Session/JWT & chống IDOR ở server.
- **Next Exact Action:** Người dùng review & chạy thử (`cd server && npm start`, `cd mobile && npx expo start`).
- **Environment Notes:** Node `v24.22.1`, MySQL 8.0 (`MySQL80`), Expo SDK `58`, nhánh Git `feat/school-grade-portal`.

---

## Checklist đối chiếu 100% `ref/Yeu cau BTL.pdf`

### Website
- [x] Lưu trữ dữ liệu bằng database MySQL (`server/database.sql`, `server/db.js`, `server/seed.js`)
- [x] Đăng nhập, đăng xuất phân biệt 2 vai trò `admin`, `user` (`server/auth.js`, `views/login.ejs`, `public/login.js`)
- [x] Trang hiển thị nội dung theo mã (`/student/:code`) — `user` chỉ xem mã mình (chống IDOR), `admin` chuyển xem được mọi mã (`views/student.ejs`, `public/student.js`)
- [x] Form bình luận & đánh giá 4 trường (tên, email, nội dung, 1–5 sao) dành cho học sinh + hiển thị công khai (`views/student.ejs`, `routes/api.js`)
- [x] Trang chủ sau 1 phút (`60000ms`) hiện popup quảng cáo 1 sản phẩm định trước; bấm Đóng lưu cookie `hide_promo_popup=true` không hiện lại (`views/index.ejs`, `public/common.js`)
- [x] Trang giới thiệu, thông tin liên hệ & form gửi ý kiến liên hệ (`views/about.ejs`, `public/common.js`, `routes/api.js`)
- [x] Trang quản trị (`/admin`): hiện tổng lượt view toàn Website, cập nhật điểm môn học & nội dung các trang, hiện danh sách & xóa bình luận (Mã HS là nút bấm mở thẳng bảng điểm tương ứng) (`views/admin.ejs`, `public/admin.js`, `routes/api.js`)
- [x] Giao diện responsive 3 ngưỡng `>1200px`, `800px–1200px`, `<800px` (`server/public/style.css`)
- [x] 100% tự viết (0 thư viện UI ngoài, chỉ dùng thẻ HTML cơ bản trong bài giảng)

### Mobile App (React Native — Expo Go SDK 58)
- [x] Giao tiếp với Website bằng REST API `/api/*` (`mobile/api.js`)
- [x] Màn hình chính (`mobile/screens/HomeScreen.js`)
- [x] Màn hình đăng nhập / đăng xuất lưu JWT bảo mật bằng `expo-secure-store` (`mobile/screens/LoginScreen.js`)
- [x] Màn hình hiển thị bảng điểm theo mã + xem & gửi bình luận, đánh giá (`mobile/screens/StudentScreen.js`)
- [x] Màn hình giới thiệu, ý kiến và liên hệ (`mobile/screens/ContactScreen.js`)
- [x] 100% tự viết bằng `StyleSheet`, không dùng UI kit ngoài

---

## Session Log

| Thời gian | Mốc | Ghi chú |
| :--- | :---: | :--- |
| 2026-12-13 | CP0 → CP7 | Khởi tạo và hoàn thiện bản đầu tiên trên nhánh `feat/school-grade-portal`, qua reviewer độc lập và pass 16/16 test. |
| 2026-12-14 | Refactor tối giản | Tối giản mạnh toàn bộ code theo góp ý người dùng: chỉ dùng thẻ HTML cơ bản trong bài giảng (bỏ `aria-*`, `role`, `<svg>`, `<article>`, `<aside>`), bỏ tên trường thật, rút gọn `style.css` (~115 dòng), gộp API vào `routes/api.js`, ẩn form đánh giá với `admin`, rút gọn `/admin` về 1 trang (không 5 tab, Mã HS trong bảng bình luận là nút bấm sang `/student/:code`), bỏ ô IP khỏi Màn hình chính Mobile và xóa file mẫu thừa. |
| 2026-12-18 | Chuyển sang HTML thuần | Bỏ hoàn toàn EJS (`views/`, `routes/pages.js`, gói `ejs`), chuyển sang 5 file `.html` thuần trong `server/public/` và viết lại toàn bộ code JS/Node theo kiểu mỗi dòng 1 việc đơn giản (`for`, `if/else`), giữ nguyên Session/JWT & chống IDOR ở server. |
