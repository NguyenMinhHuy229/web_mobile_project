# Thiết Kế Dự Án: Website + Mobile App Quản Lý Điểm Trường Phổ Thông

> **Trạng thái:** Đã được người dùng phê duyệt (2026-12-13)
> **Ngày cập nhật:** 2026-12-13
> **Tài liệu nguồn:** `ref/Yeu cau BTL.pdf`, `ref/slides/` (bài giảng Web & Mobile), `ref/link_ref.md`
> **Môi trường trên máy:** Node.js `v24.22.1`, MySQL 8.0 (`MySQL80` đang chạy), Android Emulator (`Medium_Phone`), Expo SDK mới nhất (`58`).

---

## 1. Mục tiêu & Nguyên tắc thiết kế (Đơn giản — Đủ điểm tối đa)

1. **Đạt 100% điểm chính và toàn bộ điểm cộng** trong `ref/Yeu cau BTL.pdf` cho cả Website và Mobile App.
2. **Code ngắn, phẳng, ít file, dễ đọc và dễ sửa trực tiếp khi thầy yêu cầu chỉnh giao diện lúc chấm bài:**
   - Không chia quá nhiều lớp thư mục hay file phụ lắt nhắt.
   - Mỗi trang Web và mỗi màn hình Mobile tương ứng **1-1 với đúng 1 file** có tên rõ ràng.
   - Viết comment tiếng Việt rõ ràng ở các khối chính (đặc biệt các chỗ thầy hay hỏi: popup 1 phút + cookie, responsive 800px / 1200px, phân quyền admin/user, tính điểm, gọi API).
3. **Tuyệt đối tránh án phạt `-10` điểm:**
   - Không copy code từ repo tham khảo.
   - Không dùng bộ giao diện có sẵn (không Bootstrap, Tailwind, jQuery, React Native Paper…). Toàn bộ giao diện Web tự viết bằng HTML/CSS/JS thuần, Mobile tự viết bằng `StyleSheet` cơ bản của React Native.
4. **Dễ tiếp tục nếu AI bị gián đoạn giữa chừng:** Chỉ dùng **3 file `.md`** cố định trong `docs/` để theo dõi tiến độ và chỉ đường tới từng file code.

---

## 2. Cấu trúc thư mục tối giản (Nhìn tên file biết ngay chỗ sửa)

```text
final_project/
├── ref/                              # Tài liệu tham khảo (không sửa)
│   ├── Yeu cau BTL.pdf               # Đề bài & thang điểm
│   ├── link_ref.md                   # Link repo tham khảo
│   └── slides/                       # 20 file bài giảng .pptx
│
├── docs/                             # 3 file quản lý cho AI & hướng dẫn tìm file khi bảo vệ
│   ├── DESIGN.md                     # File này: bản thiết kế tổng thể
│   ├── PROGRESS_CHECKLIST.md         # Trạng thái hiện tại + danh sách 8 chặng (CP0 -> CP7)
│   └── CODE_MAP.md                   # Chỉ đường: muốn sửa giao diện/chức năng nào -> mở file nào
│
├── server/                           # Máy chủ + Website (Express + EJS + MySQL) — ~17 file
│   ├── package.json
│   ├── .env.example                  # Mẫu cấu hình kết nối MySQL
│   ├── server.js                     # File chạy chính (khởi tạo web + gắn các đường dẫn)
│   ├── db.js                         # Kết nối MySQL
│   ├── auth.js                       # Đăng nhập, mã hóa mật khẩu, kiểm tra quyền admin/user
│   ├── database.sql                  # Tạo bảng MySQL
│   ├── seed.js                       # Tạo sẵn dữ liệu mẫu (1 admin + 3 học sinh)
│   ├── routes/
│   │   ├── pages.js                  # Mở 5 trang web + tự đếm lượt xem trang
│   │   ├── api.js                    # API chung: đăng nhập, xem điểm theo mã, bình luận, liên hệ
│   │   └── admin.js                  # API quản trị: tổng view, thêm/sửa/xóa HS, nhập điểm, sửa nội dung, xóa bình luận
│   ├── views/                        # 5 trang Web + 2 khung dùng chung (đỡ phải sửa menu ở 5 chỗ)
│   │   ├── partials/
│   │   │   ├── header.ejs            # Thanh menu trên cùng (dùng chung cả 5 trang)
│   │   │   └── footer.ejs            # Chân trang (dùng chung cả 5 trang)
│   │   ├── index.ejs                 # 1. Trang chủ (+ khung popup quảng cáo sau 1 phút)
│   │   ├── login.ejs                 # 2. Trang đăng nhập
│   │   ├── student.ejs               # 3. Trang bảng điểm theo mã học sinh + bình luận & đánh giá
│   │   ├── about.ejs                 # 4. Trang giới thiệu & form liên hệ
│   │   └── admin.ejs                 # 5. Trang quản trị
│   └── public/                       # Giao diện & xử lý phía trình duyệt
│       ├── style.css                 # 1 file CSS duy nhất (chia mục rõ, có 3 mốc <800, 800-1200, >1200)
│       ├── common.js                 # Xử lý menu, đăng xuất, popup 1 phút + cookie, thông báo nhỏ
│       ├── login.js                  # Xử lý trang đăng nhập
│       ├── student.js                # Xử lý trang bảng điểm & gửi bình luận
│       └── admin.js                  # Xử lý trang quản trị (HS, điểm, nội dung, bình luận, view)
│
└── mobile/                           # App điện thoại (React Native + Expo Go SDK 58) — 6 file code chính
    ├── package.json
    ├── app.json
    ├── App.js                        # Thanh 4 tab chính + lưu trạng thái người đang đăng nhập
    ├── api.js                        # Địa chỉ máy chủ (lưu trên máy) + các hàm gọi API lên server
    └── screens/                      # Đúng 4 màn hình khớp 1-1 với đề bài
        ├── HomeScreen.js             # 1. Màn hình chính (+ chọn HS nếu là admin, chỉnh IP máy chủ)
        ├── LoginScreen.js            # 2. Màn hình đăng nhập / đăng xuất
        ├── StudentScreen.js          # 3. Màn hình bảng điểm theo mã + xem & gửi bình luận/đánh giá
        └── ContactScreen.js          # 4. Màn hình giới thiệu & gửi ý kiến liên hệ
```

---

## 3. Các phương án đã cân nhắc & Lý do chọn

- **Cách A (5 file HTML tĩnh + API):** Đơn giản nhưng phải lặp lại phần Menu & Chân trang ở cả 5 file HTML; đường dẫn có đuôi `.html?code=HS001`.
- **Cách B (EJS hoàn toàn + viết thêm bộ API riêng cho Mobile):** Phải viết gấp đôi phần xử lý cho Web và Mobile.
- **Cách C — Đã chọn (EJS rất mỏng chỉ để gom Menu/Chân trang + dùng chung 1 bộ API cho cả Web và Mobile):** Ít file tương đương Cách A, không phải sửa menu ở 5 chỗ, đường dẫn gọn đẹp `/student/HS001`, dùng đủ kiến thức bài giảng (`Express`, `EJS`, `MySQL`, `Cookie`, `Session`, `Fetch`, `JWT`), và chỉ có 1 bộ API duy nhất.

---

## 4. Cơ sở dữ liệu MySQL (`school_grades_db`) — 6 bảng gọn gàng

1. **`students`** *(Hồ sơ học sinh)*: `student_code` (mã HS, khóa chính — vd `HS001`), `full_name`, `class_name`, `school_year`, `teacher_note`.
2. **`users`** *(Tài khoản đăng nhập)*: `id`, `username` (duy nhất — với học sinh chính là `student_code`), `password_hash` (mã hóa bằng hàm `crypto` có sẵn của Node.js), `full_name`, `role` (`'admin'` hoặc `'user'`), `student_code` (gắn với `students`, xóa học sinh thì tự xóa tài khoản).
3. **`grades`** *(Bảng điểm)*: `id`, `student_code`, `semester` (`'HK1'` hoặc `'HK2'`), `subject_name` (chọn từ **8 môn phổ thông cố định**: *Toán học, Ngữ văn, Tiếng Anh, Vật lý, Hóa học, Sinh học, Lịch sử, Tin học*), `tx_score` (Thường xuyên ×1), `midterm_score` (Giữa kỳ ×2), `final_score` (Cuối kỳ ×3).
   - *Công thức tính điểm trung bình môn:* `(tx_score + midterm_score * 2 + final_score * 3) / 6`, xếp loại theo ĐTB học kỳ (`>= 8.0` Tốt, `>= 6.5` Khá, `>= 5.0` Đạt, `< 5.0` Chưa đạt).
4. **`comments`** *(Bình luận & đánh giá trên trang bảng điểm)*: `id`, `student_code`, `author_name`, `author_email`, `content`, `rating` (1–5 sao), `created_at`.
5. **`contacts`** *(Ý kiến liên hệ)*: `id`, `sender_name`, `email`, `message`, `created_at`.
6. **`site_info`** *(Nội dung trang + Tổng lượt xem)*: `info_key` (khóa chính: `'home_intro'`, `'about_intro'`, `'contact_info'`, `'total_views'`), `info_value`.

**Đồng bộ tự động khi Admin quản lý học sinh:**
- Thêm học sinh mới → tự tạo luôn tài khoản đăng nhập `user` (mật khẩu Admin nhập hoặc mặc định `123456`).
- Sửa họ tên học sinh → tự cập nhật tên trên tài khoản.
- Xóa học sinh → tự dọn sạch tài khoản, điểm và bình luận liên quan.

**Dữ liệu mẫu khởi tạo sẵn (`seed.js`):**
- Quản trị viên: `admin` / `Admin@123`.
- 3 học sinh học chung 8 môn cố định: `HS001`, `HS002`, `HS003` (mật khẩu `123456`) kèm sẵn điểm HK1, HK2 và vài bình luận mẫu.

---

## 5. Đối chiếu nhanh 100% yêu cầu trong `ref/Yeu cau BTL.pdf`

| Mục đề bài | Làm ở file nào | Cách hoạt động |
| :--- | :--- | :--- |
| **Lưu dữ liệu bằng Database** | `server/database.sql`, `server/db.js`, `server/seed.js` | Kết nối MySQL bằng `mysql2` |
| **Đăng nhập / Đăng xuất (`admin`, `user`)** | `server/auth.js`, `server/views/login.ejs`, `mobile/screens/LoginScreen.js` | Web dùng Session, Mobile dùng thẻ đăng nhập JWT lưu trong vùng bảo mật của điện thoại (`expo-secure-store`). Chặn xem trộm điểm bạn khác ngay tại máy chủ |
| **Trang hiển thị nội dung theo mã + Bình luận & đánh giá công khai** | `server/views/student.ejs`, `server/public/student.js`, `server/routes/api.js` | Đường dẫn `/student/HS001`, `/student/HS002`… Học sinh xem mã của mình; Admin bấm xem được mọi mã. Form đủ 4 ô (tên, email, nội dung, 1–5 sao), gửi xong hiện công khai ngay bên dưới |
| **Popup quảng cáo sau 1 phút + Cookie đóng không hiện lại** | `server/views/index.ejs`, `server/public/common.js` | Sau 60 giây trên Trang chủ hiện popup *Bộ Đồng phục & Sổ tay ôn thi*; bấm Đóng sẽ lưu cookie `hide_promo_popup=true` để lần mở sau không hiện nữa |
| **Trang giới thiệu & Form gửi liên hệ** | `server/views/about.ejs`, `server/routes/api.js` | Hiện thông tin trường lấy từ DB + form gửi ý kiến lưu vào bảng `contacts` |
| **Trang quản trị (+3 mục điểm cộng)** | `server/views/admin.ejs`, `server/public/admin.js`, `server/routes/admin.js` | Hiện tổng lượt view toàn web; thêm/sửa/xóa học sinh & nhập/sửa điểm; sửa nội dung Trang chủ & Giới thiệu; xem danh sách & xóa bình luận (và lời nhắn liên hệ) |
| **Responsive 3 ngưỡng `800px`, `1200px`** | `server/public/style.css` | `> 1200px`: 3–4 cột (bảng điểm & bình luận nằm cạnh nhau); `800px–1200px`: 2 cột; `< 800px`: 1 cột, menu thu gọn, bảng điểm cuộn ngang |
| **Mobile App (API + 4 màn hình + Bình luận)** | `mobile/App.js`, `mobile/api.js`, `mobile/screens/*.js` | Gọi chung bộ `/api/*` của server. Đủ 4 màn hình (Trang chủ, Đăng nhập, Bảng điểm + Bình luận/Đánh giá, Liên hệ). Có sẵn ô đổi địa chỉ IP Wi-Fi để nối từ điện thoại thật |

---

## 6. Danh sách đường dẫn API gọn (dùng chung cho Web và Mobile)

- **Tài khoản:** `POST /api/login`, `POST /api/logout`, `GET /api/me`
- **Công khai:** `GET /api/info` *(lấy chữ giới thiệu Trang chủ, Giới thiệu, Liên hệ)*, `POST /api/contacts` *(gửi liên hệ)*
- **Bảng điểm & Bình luận** *(phải đăng nhập; học sinh chỉ xem mã của mình, admin xem mọi mã)*:
  - `GET /api/students/:code` *(hồ sơ + bảng điểm + danh sách bình luận)*
  - `POST /api/students/:code/comments` *(gửi bình luận & chấm 1–5 sao)*
- **Quản trị** *(chỉ `admin`)*:
  - `GET /api/admin/overview` *(tổng view, tổng học sinh, tổng bình luận, tổng liên hệ)*
  - `GET /api/admin/students`, `POST /api/admin/students`, `PUT /api/admin/students/:code`, `DELETE /api/admin/students/:code`
  - `POST /api/admin/grades` *(thêm/sửa điểm)*, `DELETE /api/admin/grades/:id`
  - `PUT /api/admin/info` *(sửa nội dung Trang chủ / Giới thiệu / Liên hệ)*
  - `GET /api/admin/comments`, `DELETE /api/admin/comments/:id`
  - `GET /api/admin/contacts`, `DELETE /api/admin/contacts/:id`

---

## 7. Cách AI tự theo dõi tiến độ để không quên việc (8 chặng `CP0 → CP7`)

Toàn bộ việc theo dõi gom gọn vào **2 file** trong `docs/` (cộng thêm file thiết kế này là đúng 3 file):
1. **`docs/PROGRESS_CHECKLIST.md`**:
   - Trên cùng là 5 dòng tóm tắt trạng thái sống (*đang ở chặng nào, vừa xong việc gì, bước tiếp theo là gì, có lỗi gì không*).
   - Bên dưới là danh sách 8 chặng:
     - `CP0`: Khởi tạo Git + tạo `PROGRESS_CHECKLIST.md` & `CODE_MAP.md` + cài đặt gói cho `server/`.
     - `CP1`: Tạo bảng MySQL (`database.sql`, `db.js`, `auth.js`, `seed.js`) và chạy nạp dữ liệu mẫu.
     - `CP2`: Viết toàn bộ API (`server.js`, `routes/api.js`, `routes/admin.js`) + chạy kiểm thử tự động các API và kiểm tra chặn xem trộm điểm.
     - `CP3`: Làm khung Website (`routes/pages.js`, `header.ejs`, `footer.ejs`, `style.css` responsive 3 ngưỡng `800px`/`1200px`, `common.js`), Trang chủ + Popup 1 phút Cookie, Trang Giới thiệu & Liên hệ.
     - `CP4`: Làm Trang Đăng nhập (`login.ejs`, `login.js`) và Trang Bảng điểm theo mã + Bình luận (`student.ejs`, `student.js`).
     - `CP5`: Làm Trang Quản trị (`admin.ejs`, `admin.js`): tổng view, quản lý HS & điểm, sửa nội dung trang, xem/xóa bình luận & liên hệ.
     - `CP6`: Tạo Mobile App Expo SDK 58 (`App.js`, `api.js` và 4 file màn hình trong `screens/`).
     - `CP7`: Kiểm thử chạy thực tế toàn bộ Web + Mobile + MySQL, rà từng dòng trong `ref/Yeu cau BTL.pdf`, viết `README.md` hướng dẫn chạy & demo.
2. **`docs/CODE_MAP.md`**:
   - Ghi rõ từng file thuộc chặng nào, làm gì, **và mục lục tra nhanh kiểu**: *"Thầy bảo sửa màu nút / popup 1 phút / bảng điểm / màn hình đăng nhập Mobile → mở đúng file nào, đoạn nào"*.
- **Quy tắc cho AI:** Làm xong mỗi chặng phải tự kiểm tra chạy thử thành công, rồi cập nhật ngay `PROGRESS_CHECKLIST.md` và `CODE_MAP.md` trước khi chuyển sang chặng kế tiếp.
