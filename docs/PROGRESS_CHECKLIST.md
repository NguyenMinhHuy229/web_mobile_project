# Kế Hoạch Triển Khai & Theo Dõi Tiến Độ (PROGRESS + CHECKLIST)

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

---

## RESUME HEADER (Đọc 5 dòng này đầu tiên khi khôi phục sau gián đoạn)

- **Active Checkpoint:** `CP7` — **HOÀN TẤT TOÀN BỘ DỰ ÁN (`CP0 → CP7`)**
- **Active Task:** `COMPLETED`
- **Status:** `COMPLETED`
- **Last Verified Step:** `CP7` hoàn tất — 16/16 test server PASS (`npm test`), Mobile Android Metro bundle PASS (`856 modules`), rà soát 0 lỗi phạt `-10`, hoàn tất 1 lượt reviewer độc lập và đã sửa dứt điểm 4/4 lỗi Important (RED → GREEN).
- **Next Exact Action:** Người dùng review và chạy thử Website (`cd server && npm start`) + Mobile App (`cd mobile && npx expo start`), rồi merge nhánh `feat/school-grade-portal` về `main` khi hài lòng.
- **Environment Notes:** Windows PowerShell 5.1; Node `v24.22.1`; npm `11.19.1`; MySQL 8.0 (`MySQL80`) đang chạy; Android Emulator (`Medium_Phone`, `Medium_Phone_API_37.0`); Expo SDK `58`.

### Giao thức khôi phục & cập nhật bắt buộc cho AI Agent
1. **Khi bắt đầu lại sau gián đoạn:** Đọc theo thứ tự `docs/PROGRESS_CHECKLIST.md` → `docs/CODE_MAP.md` → `docs/DESIGN.md`, chạy `git status` và `git log -n 5`.
2. **Khi làm từng Checkpoint:** Đổi trạng thái bước đang làm sang `[/]`, chạy đầy đủ lệnh kiểm chứng; chỉ đánh dấu `[x]` khi lệnh kiểm chứng PASS thật sự.
3. **Kết thúc mỗi Checkpoint:** Cập nhật ngay `RESUME HEADER`, ghi 1 dòng vào `Session Log` ở cuối file này, cập nhật `docs/CODE_MAP.md`, rồi `git commit`.

---

## Plan Header

**Goal:** Xây dựng hoàn chỉnh hệ thống Website + Mobile App quản lý điểm trường phổ thông đạt 100% điểm chính và toàn bộ điểm cộng theo `ref/Yeu cau BTL.pdf`, với mã nguồn ngắn gọn, phẳng, dễ đọc và dễ sửa khi bảo vệ.

**Architecture:** Một máy chủ Express + MySQL (`server/`) phục vụ 5 trang EJS mỏng (dùng chung `header.ejs`/`footer.ejs`, URL động `/student/:code`) và 1 bộ REST API thống nhất (`/api/*`) dùng chung cho cả Website (Session cookie + Fetch) lẫn Mobile App React Native Expo SDK 58 (JWT + `expo-secure-store` + Fetch).

**Tech Stack:** Node.js v24, Express 5, EJS, MySQL 8.0 (`mysql2/promise`), `express-session`, `session-file-store`, `cookie-parser`, `cors`, `jsonwebtoken`, `dotenv`, `crypto` built-in (scrypt), HTML5/CSS3/Vanilla JS thuần; Mobile: React Native + Expo SDK 58, `@react-navigation/native`, `@react-navigation/bottom-tabs`, `react-native-screens`, `react-native-safe-area-context`, `expo-secure-store`, `@react-native-async-storage/async-storage`.

**Spec:** `docs/DESIGN.md`

---

## Global Constraints

- **Không copy & không dùng thư viện UI làm sẵn (tránh phạt `-10`):** Website 100% HTML5 + CSS3 + Vanilla JS thuần (icon SVG tự vẽ, không Bootstrap/Tailwind/MUI/jQuery/FontAwesome CDN); Mobile 100% React Native Core Components + `StyleSheet` tự viết (không React Native Paper/NativeBase/Tamagui…).
- **Phân quyền thật ở Backend:** Đúng 2 vai trò `admin` và `user`; kiểm tra cả Session (Web) lẫn `Authorization: Bearer <token>` (Mobile). Không lưu mật khẩu chữ trần (hash `crypto.scrypt` có salt).
- **Cấu trúc phẳng, ít file, dễ sửa khi bảo vệ:** `server/` (~17 file phẳng, 1 file `public/style.css` duy nhất), `mobile/` (6 file code chính: `App.js`, `api.js`, 4 file `screens/*.js`), `docs/` (3 file `.md`).
- **8 môn phổ thông cố định:** `Toán học`, `Ngữ văn`, `Tiếng Anh`, `Vật lý`, `Hóa học`, `Sinh học`, `Lịch sử`, `Tin học`; 2 học kỳ `HK1`, `HK2`.
- **Công thức điểm:** `avg = Number(((tx_score + midterm_score * 2 + final_score * 3) / 6).toFixed(2))`; xếp loại học kỳ: `>= 8.0` Tốt, `>= 6.5` Khá, `>= 5.0` Đạt, `< 5.0` Chưa đạt.
- **Responsive 3 ngưỡng bắt buộc:** `< 800px` (1 cột), `800px–1200px` (2 cột), `> 1200px` (3–4 cột).
- **Popup 1 phút + Cookie trên Trang chủ:** Hiện sau `60000ms` nếu chưa có cookie `hide_promo_popup=true`; bấm đóng ghi cookie `hide_promo_popup=true; max-age=604800; path=/; SameSite=Lax`.
- **Không commit bí mật:** Không đưa mật khẩu MySQL hoặc `.env` vào git (`.gitignore` bỏ qua `server/.env`, `node_modules/`, `sessions/`).

---

## Review Focus (5 nhóm lỗi thực tế phải có test tự động khóa chặt)

1. **IDOR & Leo thang đặc quyền (`CP2`):** `user` (`HS001`) gọi `GET /api/students/HS002`, `POST /api/students/HS002/comments`, hoặc bất kỳ `/api/admin/*` (bằng Session hoặc JWT) phải nhận `403`; chưa đăng nhập nhận `401`.
2. **XSS trong bình luận & liên hệ (`CP4`, `CP5`):** Nội dung chứa `<script>alert(1)</script>` hoặc `<img src=x onerror=alert(1)>` phải được escape thành text an toàn khi hiển thị trên `/student/:code` và `/admin`.
3. **Điểm không hợp lệ & Upsert trùng môn (`CP2`):** Gửi điểm `< 0`, `> 10`, `NaN`, hoặc môn không thuộc 8 môn cố định tới `POST /api/admin/grades` phải trả `400`; gửi lại cùng `(student_code, semester, subject_name)` phải cập nhật đè sạch sẽ, không lỗi trùng khóa.
4. **Đồng bộ & Cascade giữa `students` và `users` (`CP1`, `CP2`):** Tạo trùng `student_code` ở `POST /api/admin/students` phải rollback và trả `409` (không để bản ghi mồ côi); sửa `full_name` đồng bộ sang `users.full_name`; xóa học sinh tự cascade xóa `users`, `grades`, `comments`.
5. **Đếm view đúng trang HTML & Popup Cookie (`CP3`):** `site_info.total_views` chỉ tăng khi truy cập 5 trang HTML (`/`, `/login`, `/student/:code`, `/about`, `/admin`), không tăng khi gọi `/api/*` hay tải file tĩnh (`/style.css`, `/common.js`); đóng popup trên `/` ghi cookie `hide_promo_popup=true` để lần mở lại không hẹn giờ hiện popup nữa.

---

## Checkpoints & Tasks (`CP0` → `CP7`)

### CP0: Khởi tạo Git, Cấu hình `server/` & Kiểm tra kết nối MySQL

**Rubric Coverage:** Tổ chức project (`Dòng 18`)
**Files:**
- Create: `.gitignore`
- Create: `server/package.json`
- Create: `server/.env.example`
- Create: `server/.env` *(gitignored — chứa cấu hình MySQL cục bộ)*

**Interfaces:**
- Produces: Môi trường Node/npm sẵn sàng trong `server/` với scripts `start`, `seed`, `test` (`node --test`).

- [x] **Step 1: Khởi tạo Git repo và tạo `.gitignore`**
  Tạo `.gitignore` bỏ qua `node_modules/`, `server/.env`, `server/sessions/`, `mobile/.expo/`, `*.log`. Chạy `git init` nếu chưa có `.git`.
- [x] **Step 2: Tạo `server/package.json` và cài đúng các thư viện trong bài giảng**
  Dependencies: `express`, `ejs`, `mysql2`, `express-session`, `session-file-store`, `cookie-parser`, `cors`, `jsonwebtoken`, `dotenv`. Scripts: `"start": "node server.js"`, `"seed": "node seed.js"`, `"test": "node --test tests/*.test.js"`.
- [x] **Step 3: Tạo `server/.env.example` và `server/.env`**
  Biến: `PORT=3000`, `DB_HOST=localhost`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD=...`, `DB_NAME=school_grades_db`, `SESSION_SECRET=...`, `JWT_SECRET=...`.
- [x] **Step 4: Kiểm chứng kết nối MySQL 8.0 cục bộ**
  Run: `node -e "require('dotenv').config({path:'server/.env'}); const m=require('./server/node_modules/mysql2/promise'); m.createConnection({host:process.env.DB_HOST,user:process.env.DB_USER,password:process.env.DB_PASSWORD}).then(c=>{console.log('MYSQL_OK'); return c.end();})"`
  Expected: `MYSQL_OK`
- [x] **Step 5: Cập nhật `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md` và commit**
  `git add .gitignore docs/ server/package.json server/package-lock.json server/.env.example && git commit -m "chore(cp0): init repo, docs, and server dependencies"`

---

### CP1: Cơ sở dữ liệu MySQL, Kết nối, Xác thực & Nạp dữ liệu mẫu

**Rubric Coverage:** Database (`Dòng 3`), Đăng nhập/phân biệt `admin`/`user` (`Dòng 4`)
**Files:**
- Create: `server/database.sql`
- Create: `server/db.js`
- Create: `server/auth.js`
- Create: `server/seed.js`
- Test: `server/tests/cp1-db-auth.test.js`

**Interfaces:**
- Produces `server/db.js`: exports `{ pool, FIXED_SUBJECTS, calcSubjectAvg, classifyAverage }`
  - `FIXED_SUBJECTS`: `['Toán học', 'Ngữ văn', 'Tiếng Anh', 'Vật lý', 'Hóa học', 'Sinh học', 'Lịch sử', 'Tin học']`
  - `calcSubjectAvg(tx, midterm, final) -> number` (làm tròn 2 chữ số)
  - `classifyAverage(avg) -> 'Tốt' | 'Khá' | 'Đạt' | 'Chưa đạt'`
- Produces `server/auth.js`: exports `{ hashPassword, verifyPassword, signToken, verifyToken, attachUser, requireAuth, requireAdmin, requireStudentAccess }`
  - `hashPassword(plain) -> string` (`salt:hex` bằng `crypto.scryptSync`)
  - `verifyPassword(plain, stored) -> boolean` (`crypto.timingSafeEqual`)
  - `signToken(user) -> string`, `verifyToken(token) -> object | null`
  - `attachUser(req, res, next)`: gắn `req.user` từ `req.session?.user` hoặc `Authorization: Bearer <token>`
  - `requireAuth`, `requireAdmin`, `requireStudentAccess(paramName = 'code')`

- [x] **Step 1: Viết test thất bại `server/tests/cp1-db-auth.test.js`**
  Kiểm tra:
  - `hashPassword`/`verifyPassword` đúng mật khẩu trả `true`, sai trả `false`, 2 lần hash cùng mật khẩu sinh salt khác nhau.
  - `calcSubjectAvg(8, 8.5, 9)` trả `8.67`; `classifyAverage(8.0)` = `'Tốt'`, `6.5` = `'Khá'`, `5.0` = `'Đạt'`, `4.99` = `'Chưa đạt'`.
  - `signToken`/`verifyToken` giữ nguyên `{ id, username, full_name, role, student_code }`.
  - Truy vấn MySQL xác nhận đủ 6 bảng (`students`, `users`, `grades`, `comments`, `contacts`, `site_info`) và sau khi seed có 1 `admin`, 3 học sinh (`HS001`, `HS002`, `HS003`) mỗi em đủ 8 môn × 2 kỳ (`HK1`, `HK2`), và xóa 1 học sinh thử nghiệm tự cascade xóa `users`, `grades`, `comments`.
- [x] **Step 2: Chạy test xác nhận đang FAIL**
  Run: `cd server; npm test`
  Expected: FAIL (`Cannot find module '../db'` hoặc `'../auth'`)
- [x] **Step 3: Viết `server/database.sql`**
  Định nghĩa database `school_grades_db` (`utf8mb4_unicode_ci`) và 6 bảng: `students`, `users` (`UNIQUE` + `FK student_code ON DELETE CASCADE`), `grades` (`UNIQUE (student_code, semester, subject_name)`, `CHECK` 0..10, `FK ON DELETE CASCADE`), `comments` (`CHECK rating BETWEEN 1 AND 5`, `FK ON DELETE CASCADE`), `contacts`, `site_info`.
- [x] **Step 4: Viết `server/db.js` và `server/auth.js`**
  Implement đúng chữ ký trong mục `Interfaces`, có comment tiếng Việt rõ ràng ở từng hàm.
- [x] **Step 5: Viết và chạy `server/seed.js`**
  Đọc và chạy `database.sql` (qua connection `multipleStatements: true`), sau đó nạp idempotent dữ liệu mẫu: `admin` / `Admin@123`, `HS001` (Nguyễn Minh Anh, `12A1`), `HS002` (Trần Quốc Bảo, `12A1`), `HS003` (Lê Thu Hà, `12A2`) mật khẩu `123456`, điểm đủ 8 môn × 2 kỳ, 5 bình luận mẫu, 2 liên hệ mẫu, và 4 khóa `site_info` (`home_intro`, `about_intro`, `contact_info`, `total_views = '0'`).
  Run: `cd server; npm run seed`
  Expected: In ra thông báo seed thành công, exit code `0`.
- [x] **Step 6: Chạy test CP1 xác nhận PASS**
  Run: `cd server; npm test`
  Expected: Toàn bộ test trong `cp1-db-auth.test.js` PASS.
- [x] **Step 7: Cập nhật `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md` và commit**
  `git add docs/ server/database.sql server/db.js server/auth.js server/seed.js server/tests/cp1-db-auth.test.js && git commit -m "feat(cp1): MySQL schema, db helpers, auth module, and seed data"`

---

### CP2: Máy chủ Express & Toàn bộ REST API (`/api/*`) + Bảo mật

**Rubric Coverage:** Đăng nhập/xuất (`Dòng 4`), Nội dung theo mã + Bình luận (`Dòng 5–7`), Liên hệ (`Dòng 11`), Quản trị (`Dòng 12–15`), API cho Mobile (`Dòng 21`)
**Files:**
- Create: `server/routes/api.js`
- Create: `server/routes/admin.js`
- Create: `server/server.js` (xuất `{ app }` để test, chỉ `app.listen` khi chạy trực tiếp `require.main === module`)
- Test: `server/tests/cp2-api.test.js`

**Interfaces:**
- Consumes: `server/db.js`, `server/auth.js`
- Produces: Express app với các endpoint cố định:
  - `POST /api/login` (`{ username, password }`) → `{ ok: true, token, user }` + thiết lập `req.session.user`
  - `POST /api/logout` → xóa session, trả `{ ok: true }`
  - `GET /api/me` → `{ ok: true, user: req.user || null }`
  - `GET /api/info` → `{ ok: true, info: { home_intro, about_intro, contact_info }, subjects: FIXED_SUBJECTS }`
  - `POST /api/contacts` (`{ sender_name, email, message }`) → `201 { ok: true, id }`
  - `GET /api/students/:code` (`requireAuth`, `requireStudentAccess`) → `{ ok: true, student, grades: { HK1: [...], HK2: [...] }, summary: { HK1: { avg, rank }, HK2: { avg, rank }, year: { avg, rank } }, comments: [...] }`
  - `POST /api/students/:code/comments` (`requireAuth`, `requireStudentAccess`) (`{ author_name, author_email, content, rating }`) → `201 { ok: true, comment }`
  - `GET /api/admin/overview` (`requireAuth`, `requireAdmin`) → `{ ok: true, total_views, total_students, total_comments, total_contacts }`
  - `GET /api/admin/students`, `POST /api/admin/students` (`{ student_code, full_name, class_name, school_year, teacher_note, password? }`), `PUT /api/admin/students/:code`, `DELETE /api/admin/students/:code`
  - `POST /api/admin/grades` (`{ student_code, semester, subject_name, tx_score, midterm_score, final_score }`), `DELETE /api/admin/grades/:id`
  - `PUT /api/admin/info` (`{ home_intro?, about_intro?, contact_info? }`)
  - `GET /api/admin/comments`, `DELETE /api/admin/comments/:id`
  - `GET /api/admin/contacts`, `DELETE /api/admin/contacts/:id`

- [x] **Step 1: Viết test thất bại `server/tests/cp2-api.test.js`**
  Khởi động `app` trên port ngẫu nhiên (`0`), dùng `fetch` kiểm tra đủ:
  1. Login `admin` (nhận `token` + cookie session) & login `HS001`; sai mật khẩu trả `401`.
  2. **Review Focus #1 (IDOR & Role):** Chưa đăng nhập gọi `/api/students/HS001` trả `401`; `HS001` gọi `GET /api/students/HS002`, `POST /api/students/HS002/comments`, và `GET /api/admin/overview` (cả Session lẫn Bearer JWT) đều trả `403`; `admin` gọi `/api/students/HS001` và `/api/students/HS002` đều trả `200` với dữ liệu khác nhau theo mã.
  3. Gửi bình luận (thiếu trường hoặc `rating = 6` trả `400`; hợp lệ trả `201` và xuất hiện trong `GET /api/students/HS001`).
  4. Gửi liên hệ `POST /api/contacts` không cần đăng nhập trả `201` và xuất hiện trong `GET /api/admin/contacts`.
  5. **Review Focus #3 (Grades validation & upsert):** `tx_score = 11`, `final_score = -1`, `subject_name = 'Môn lạ'` trả `400`; gửi điểm hợp lệ 2 lần cùng `(student_code, semester, subject_name)` cập nhật đè sạch sẽ, trả `200`.
  6. **Review Focus #4 (Student-User sync & duplicate rollback):** `POST /api/admin/students` tạo `HS999` → đăng nhập được bằng `HS999` + mật khẩu mặc định `123456`; tạo trùng `HS999` trả `409`; `PUT /api/admin/students/HS999` đổi tên → `GET /api/me` của `HS999` thấy tên mới; `DELETE /api/admin/students/HS999` xóa sạch cả `users`, `grades`, `comments`.
  7. Admin cập nhật `PUT /api/admin/info` và xóa bình luận/liên hệ (`DELETE /api/admin/comments/:id`, `DELETE /api/admin/contacts/:id`).
- [x] **Step 2: Chạy test xác nhận FAIL**
  Run: `cd server; npm test`
  Expected: FAIL (`Cannot find module '../server'`)
- [x] **Step 3: Viết `server/routes/api.js`, `server/routes/admin.js`, và `server/server.js`**
  Cấu hình CORS (cho phép trình duyệt & Expo Go), `express.json()`, `express.urlencoded()`, `cookieParser()`, `express-session` (`session-file-store`, `httpOnly: true`, `sameSite: 'lax'`), `attachUser`, gắn `/api` và `/api/admin`. Mọi truy vấn SQL dùng prepared statements (`?`); mọi lỗi validation trả `400`/`409` kèm thông báo tiếng Việt rõ ràng.
- [x] **Step 4: Chạy test CP1 + CP2 xác nhận PASS 100%**
  Run: `cd server; npm test`
  Expected: Toàn bộ test PASS (và dọn sạch dữ liệu test `HS999` sau khi chạy).
- [x] **Step 5: Cập nhật `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md` và commit**
  `git add docs/ server/server.js server/routes/api.js server/routes/admin.js server/tests/cp2-api.test.js && git commit -m "feat(cp2): Express server and unified REST API with auth and IDOR protection"`

---

### CP3: Khung Website EJS, CSS Thuần Responsive 3 Ngưỡng, Trang Chủ (Popup 1 Phút Cookie) & Giới Thiệu/Liên Hệ

**Rubric Coverage:** Popup 1 phút + Cookie (`Dòng 8–9`), Giới thiệu & Form liên hệ (`Dòng 10–11`), Đếm view toàn web (`Dòng 13`), Responsive 3 ngưỡng `800px` & `1200px` (`Dòng 16`), Giao diện tự viết (`Dòng 17`, `19`)
**Files:**
- Create: `server/routes/pages.js`
- Create: `server/views/partials/header.ejs`
- Create: `server/views/partials/footer.ejs`
- Create: `server/views/index.ejs`
- Create: `server/views/about.ejs`
- Create: `server/public/style.css`
- Create: `server/public/common.js`
- Modify: `server/server.js` (cấu hình EJS `view engine`, static `public/`, gắn `routes/pages.js`)
- Test: `server/tests/cp3-web-public.test.js`

**Interfaces:**
- Consumes: `server/db.js`, `server/auth.js`, `/api/info`, `/api/contacts`, `/api/logout`
- Produces:
  - HTML Routes: `GET /`, `GET /about` (và stub `GET /login`, `GET /student/:code`, `GET /admin` sẽ hoàn thiện view ở CP4–CP5), middleware đếm `total_views` chỉ cho trang HTML.
  - `server/public/common.js`: cung cấp trên `window.App`: `{ escapeHtml, showToast, setCookie, getCookie, apiFetch }` dùng chung cho `login.js`, `student.js`, `admin.js`.
  - `server/public/style.css`: bộ CSS thuần duy nhất (tông màu xanh cổ vịt đậm `#0F4C5C`, nền sáng `#F8FAFC`, nhấn cam hổ phách `#D97706`), có rõ 3 ngưỡng `@media (max-width: 1200px)` và `@media (max-width: 800px)` với comment tiếng Việt theo từng mục.

- [x] **Step 1: Viết test thất bại `server/tests/cp3-web-public.test.js`**
  Kiểm tra:
  - `GET /` trả `200`, chứa tiêu đề trường, phần tử `#promo-popup` (có nút đóng gọi cookie), link `/style.css` và `/common.js`, không chứa CDN ngoài (Bootstrap/Tailwind/jQuery).
  - `GET /about` trả `200`, chứa nội dung từ `site_info` và `#contact-form` đủ 3 ô (`sender_name`, `email`, `message`).
  - **Review Focus #5 (Page view counter):** Kiểm tra `total_views` tăng đúng `+1` khi gọi `GET /` và `+1` khi gọi `GET /about`, nhưng **không tăng** khi gọi `GET /api/info`, `GET /style.css`, `GET /common.js`.
  - Kiểm tra `server/public/style.css` chứa cả `@media (max-width: 1200px)` và `@media (max-width: 800px)`.
  - Kiểm tra `server/public/common.js` chứa thời gian `60000` (1 phút) và cookie `hide_promo_popup`.
- [x] **Step 2: Chạy test xác nhận FAIL**
  Run: `cd server; npm test`
  Expected: FAIL (`404` cho `GET /` và `GET /about`)
- [x] **Step 3: Viết `routes/pages.js`, `partials/header.ejs`, `partials/footer.ejs`, `index.ejs`, `about.ejs`, `public/style.css`, `public/common.js` và gắn vào `server.js`**
  - Trong `index.ejs`: Hero giới thiệu trường (đọc `home_intro` từ DB), lưới thống kê 4 thẻ (đổi 4 cột → 2 cột ở `<=1200px` → 1 cột ở `<=800px`), hướng dẫn vai trò, và khung `#promo-popup` quảng cáo *Bộ Đồng phục & Sổ tay ôn thi năm học mới* (minh họa SVG tự vẽ).
  - Trong `common.js`: Menu hamburger cho `< 800px`, nút đăng xuất gọi `POST /api/logout`, logic popup hẹn `setTimeout(..., 60000)` khi `getCookie('hide_promo_popup') !== 'true'` và ghi `hide_promo_popup=true; max-age=604800; path=/; SameSite=Lax` khi bấm nút đóng; xử lý submit `#contact-form` gọi `POST /api/contacts` kèm toast UI mượt (không dùng `alert()`).
- [x] **Step 4: Chạy toàn bộ test xác nhận PASS**
  Run: `cd server; npm test`
  Expected: Toàn bộ test CP1 + CP2 + CP3 PASS.
- [x] **Step 5: Cập nhật `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md` và commit**
  `git add docs/ server/ && git commit -m "feat(cp3): EJS layout, responsive CSS (800/1200px), home popup cookie, and about/contact page"`

---

### CP4: Website — Trang Đăng Nhập & Trang Bảng Điểm Theo Mã (`/student/:code`) + Bình Luận Công Khai

**Rubric Coverage:** Đăng nhập/xuất (`Dòng 4`), Trang nội dung theo mã (`Dòng 5`), Form bình luận & đánh giá + hiển thị công khai (`Dòng 6–7`)
**Files:**
- Create: `server/views/login.ejs`
- Create: `server/views/student.ejs`
- Create: `server/public/login.js`
- Create: `server/public/student.js`
- Modify: `server/routes/pages.js` (render `login.ejs` và `student.ejs` kèm kiểm tra đăng nhập/IDOR trên trang `/student/:code`)
- Test: `server/tests/cp4-web-student.test.js`

**Interfaces:**
- Consumes: `window.App` (`common.js`), `/api/login`, `/api/students/:code`, `/api/students/:code/comments`
- Produces:
  - `GET /login`: giao diện đăng nhập (`username`, `password`) + ghi chú tài khoản demo để giảng viên tiện chấm.
  - `GET /student/:code`: nếu chưa đăng nhập → chuyển hướng `/login`; nếu `user` mở mã khác mã mình → trả `403` (giao diện thông báo không có quyền, kèm nút về bảng điểm của mình); nếu hợp lệ → render `student.ejs` truyền `studentCode`, `user`.

- [x] **Step 1: Viết test thất bại `server/tests/cp4-web-student.test.js`**
  Kiểm tra:
  - `GET /login` trả `200` chứa `#login-form`.
  - Chưa đăng nhập vào `GET /student/HS001` chuyển hướng `302` về `/login`.
  - Đăng nhập `HS001` bằng cookie session: `GET /student/HS001` trả `200` chứa `#grade-table` và `#comment-form` (đủ 4 trường tên, email, rating 1–5, nội dung); `GET /student/HS002` trả `403`.
  - Đăng nhập `admin`: mở cả `GET /student/HS001` và `GET /student/HS002` đều trả `200`.
  - **Review Focus #2 (XSS escape):** Kiểm tra hàm `escapeHtml` trong `common.js` (và kiểm tra render bình luận có chứa `<script>alert(1)</script>` không để lọt thẻ `<script>` thô).
- [x] **Step 2: Chạy test xác nhận FAIL**
  Run: `cd server; npm test`
  Expected: FAIL
- [x] **Step 3: Viết `login.ejs`, `login.js`, `student.ejs`, `student.js` và cập nhật `routes/pages.js`**
  - `login.js`: submit `POST /api/login`, nếu `admin` chuyển `/admin`, nếu `user` chuyển `/student/${user.student_code}`.
  - `student.ejs` + `student.js`:
    - Bố cục 2 cột song song trên `> 1200px` (bảng điểm trái 65%, hồ sơ & bình luận phải 35%), đổi sang 2 hàng ở `800–1200px` và 1 cột + `.table-scroll` ở `< 800px`.
    - Bộ lọc `HK1` / `HK2` / `Cả năm`, hiển thị đầy đủ 3 cột điểm (`TX`, `GK`, `CK`), `ĐTB môn`, `ĐTB học kỳ`, `Xếp loại`, nhận xét GVCN.
    - Nếu là `admin`, có nút quay lại `/admin` và dropdown chuyển nhanh giữa các mã học sinh (`HS001`, `HS002`, `HS003`…).
    - Khung **Phản hồi / Phúc khảo & Đánh giá** đủ 4 trường (tên, email, chấm 1–5 sao, nội dung), gửi qua `POST /api/students/:code/comments`, render ngay danh sách bình luận công khai đã `escapeHtml`.
- [x] **Step 4: Chạy toàn bộ test xác nhận PASS**
  Run: `cd server; npm test`
  Expected: Toàn bộ test CP1 → CP4 PASS.
- [x] **Step 5: Cập nhật `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md` và commit**
  `git add docs/ server/ && git commit -m "feat(cp4): login page and dynamic student grade detail page with public comments/ratings"`

---

### CP5: Website — Trang Quản Trị (`/admin`) Đầy Đủ 3 Mục Điểm Cộng

**Rubric Coverage:** Trang quản trị (`Dòng 12`), Tổng view (`Dòng 13`), Cập nhật nội dung các trang (`Dòng 14`), Danh sách & xóa bình luận (`Dòng 15`)
**Files:**
- Create: `server/views/admin.ejs`
- Create: `server/public/admin.js`
- Modify: `server/routes/pages.js` (bảo vệ `GET /admin`: chưa đăng nhập → `302 /login`, `user` → `403`, `admin` → `200` render `admin.ejs`)
- Test: `server/tests/cp5-web-admin.test.js`

**Interfaces:**
- Consumes: `window.App` (`common.js`), toàn bộ `/api/admin/*`
- Produces: Dashboard `/admin` với 4 thẻ thống kê nổi bật (Tổng lượt view toàn Website, Tổng học sinh, Tổng bình luận, Tổng liên hệ) và 4 tab chức năng:
  1. **Học sinh & Bảng điểm:** Bảng danh sách học sinh (có nút **Xem trang `/student/:code`**, **Sửa hồ sơ**, **Nhập/Sửa điểm**, **Xóa**), form thêm học sinh mới (tự tạo tài khoản `user`), form chọn học sinh + học kỳ + dropdown 8 môn cố định để nhập/sửa điểm 3 cột (`TX`, `GK`, `CK`).
  2. **Nội dung các trang:** Chỉnh sửa & lưu trực tiếp `home_intro` (Trang chủ), `about_intro` (Trang giới thiệu), `contact_info` (Thông tin liên hệ).
  3. **Bình luận & Đánh giá:** Bảng toàn bộ bình luận (mã HS, người gửi, email, số sao, nội dung đã escape XSS, thời gian) + nút **Xóa**.
  4. **Ý kiến liên hệ:** Bảng tin nhắn từ form liên hệ + nút **Xóa**.

- [x] **Step 1: Viết test thất bại `server/tests/cp5-web-admin.test.js`**
  Kiểm tra:
  - Chưa đăng nhập vào `GET /admin` trả `302 /login`.
  - Đăng nhập `user` (`HS001`) vào `GET /admin` trả `403`.
  - Đăng nhập `admin` vào `GET /admin` trả `200`, chứa các khu vực `#stat-views`, `#students-section`, `#grades-section`, `#content-section`, `#comments-section`, `#contacts-section`.
- [x] **Step 2: Chạy test xác nhận FAIL**
  Run: `cd server; npm test`
  Expected: FAIL
- [x] **Step 3: Viết `server/views/admin.ejs`, `server/public/admin.js` và cập nhật `routes/pages.js`**
  Đảm bảo mọi chuỗi dữ liệu người dùng (bình luận, liên hệ, tên học sinh) đều qua `App.escapeHtml`, có xác nhận trước khi xóa, và thông báo toast mượt sau mỗi thao tác.
- [x] **Step 4: Chạy toàn bộ test xác nhận PASS**
  Run: `cd server; npm test`
  Expected: Toàn bộ test CP1 → CP5 PASS.
- [x] **Step 5: Cập nhật `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md` và commit**
  `git add docs/ server/ && git commit -m "feat(cp5): admin dashboard with views, student/grade CRUD, content editor, and comment moderation"`

---

### CP6: Mobile App React Native (Expo Go SDK 58) — 6 File Code Gọn & Đủ 4 Màn Hình

**Rubric Coverage:** Giao tiếp API (`Dòng 21`), Màn hình chính (`Dòng 22`), Màn hình đăng nhập (`Dòng 23`), Màn hình nội dung + Bình luận/đánh giá (`Dòng 24–25`), Màn hình ý kiến & liên hệ (`Dòng 26`), Giao diện & tổ chức tự viết (`Dòng 27–29`)
**Files:**
- Create: `mobile/` (khởi tạo bằng `npx create-expo-app@latest mobile --template blank`, cài đúng gói theo SDK 58 bằng `npx expo install`)
- Create/Modify: `mobile/App.js`
- Create: `mobile/api.js`
- Create: `mobile/screens/HomeScreen.js`
- Create: `mobile/screens/LoginScreen.js`
- Create: `mobile/screens/StudentScreen.js`
- Create: `mobile/screens/ContactScreen.js`

**Interfaces:**
- Consumes: Toàn bộ REST API `/api/*` của `server/`
- Produces `mobile/api.js`: exports `{ getServerUrl, setServerUrl, getSavedToken, saveToken, clearToken, apiRequest, DEFAULT_SERVER_URL }`
  - `DEFAULT_SERVER_URL`: `http://10.0.2.2:3000` (mặc định chạy thẳng trên Android Emulator; người dùng đổi sang `http://<IP_LAN>:3000` trên `HomeScreen` khi dùng điện thoại thật qua Expo Go, lưu trong `AsyncStorage`).
  - `saveToken` / `getSavedToken` / `clearToken`: dùng `expo-secure-store` (đúng Slide 19 bài `11. Networking.pptx`).
  - `apiRequest(path, options)`: tự đọc `serverUrl` + `token`, gắn header `Authorization: Bearer <token>`, parse JSON và ném lỗi tiếng Việt gọn nếu mạng/API lỗi.

- [x] **Step 1: Khởi tạo dự án Expo SDK 58 và cài đúng thư viện có trong slide AC3040**
  Run: `npx create-expo-app@latest mobile --template blank --no-install` (hoặc cài trực tiếp), sau đó trong `mobile/`: `npm install` và `npx expo install @react-navigation/native @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context expo-secure-store @react-native-async-storage/async-storage`.
  Kiểm tra `mobile/package.json` xác nhận **không** cài bất kỳ UI component library ngoài nào.
- [x] **Step 2: Viết `mobile/api.js`**
  Cài đặt lưu/đọc `serverUrl` bằng `AsyncStorage`, lưu/đọc/xóa JWT bằng `expo-secure-store`, và hàm `apiRequest`.
- [x] **Step 3: Viết 4 màn hình trong `mobile/screens/` (100% Core Components + `StyleSheet` đồng bộ bảng màu `#0F4C5C` / `#F8FAFC` / `#D97706`)**
  - `HomeScreen.js`: Tải `GET /api/info`, hiển thị giới thiệu trường & trạng thái tài khoản; nếu `user` có nút mở ngay bảng điểm của mình; nếu `admin` tải `GET /api/admin/students` để bấm chọn mở bảng điểm của từng mã học sinh (`HS001`, `HS002`, `HS003`…); có khung cấu hình & kiểm tra kết nối `Server URL` (lưu `AsyncStorage`).
  - `LoginScreen.js`: Nếu chưa đăng nhập → form `username`/`password` gọi `POST /api/login`, lưu JWT vào `expo-secure-store`; nếu đã đăng nhập → hiện thông tin tài khoản, vai trò (`Quản trị viên` / `Học sinh`) và nút **Đăng xuất** gọi `POST /api/logout` + xóa token.
  - `StudentScreen.js`: Gọi `GET /api/students/:code` (nếu chưa đăng nhập hiện nút chuyển sang tab Đăng nhập; nếu `admin` có thanh chọn nhanh mã học sinh ở đầu màn hình); chuyển tab `HK1` / `HK2` / `Cả năm`; hiển thị bảng điểm 3 cột + ĐTB + xếp loại; hiển thị danh sách bình luận/đánh giá công khai và **form gửi bình luận + chọn 1–5 sao** gọi `POST /api/students/:code/comments`, gửi xong tự tải lại danh sách mới.
  - `ContactScreen.js`: Tải thông tin trường từ `GET /api/info` + form gửi ý kiến liên hệ (`sender_name`, `email`, `message`) gọi `POST /api/contacts`.
- [x] **Step 4: Viết `mobile/App.js`**
  Quản lý state `{ user, selectedCode }` gọn gàng, tự khôi phục phiên từ `expo-secure-store` + `GET /api/me` lúc mở app, và điều hướng 4 tab (`Trang chủ`, `Bảng điểm`, `Liên hệ`, `Tài khoản`) bằng `@react-navigation/bottom-tabs`.
- [x] **Step 5: Kiểm chứng bundle/cú pháp Mobile App**
  Run: `cd mobile; npx expo export --platform android --output-dir .expo-check` (sau đó xóa thư mục `.expo-check` tạm).
  Expected: Export bundle thành công không có lỗi syntax/import/Metro trên Node v24.
- [x] **Step 6: Cập nhật `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md` và commit**
  `git add docs/ mobile/ && git commit -m "feat(cp6): React Native Expo SDK 58 mobile app with 4 rubric screens and REST API integration"`

---

### CP7: Kiểm Thử Tích Hợp End-to-End, Rà Soát 100% Rubric & Hướng Dẫn Chạy (`README.md`)

**Rubric Coverage:** Toàn bộ 29 dòng trong `ref/Yeu cau BTL.pdf` (kiểm tra cả tiêu chí không vi phạm penalty `-10`)
**Files:**
- Create: `README.md` (hướng dẫn cài đặt, chạy Web, chạy Mobile trên Emulator & điện thoại thật, danh sách tài khoản demo, kịch bản demo từng mục rubric)
- Modify: `docs/PROGRESS_CHECKLIST.md`, `docs/CODE_MAP.md`

- [x] **Step 1: Chạy lại toàn bộ test backend & web (`npm test`)**
  Run: `cd server; npm test`
  Expected: 100% PASS, 0 failures.
- [x] **Step 2: Kiểm tra trực tiếp Website trên server thật (hoặc headless/browser check)**
  Khởi động `server/` thật, kiểm tra phản hồi các trang `/`, `/login`, `/student/HS001`, `/about`, `/admin`, kiểm tra responsive 3 ngưỡng `>1200px`, `800–1200px`, `<800px`, kiểm tra luồng đăng nhập, bình luận, quản trị, và xác nhận không có lỗi console/500.
- [x] **Step 3: Kiểm tra rà soát chống phạt `-10` (Dependency & Asset Audit)**
  Kiểm tra `server/package.json`, `mobile/package.json`, `server/views/**/*.ejs`, `server/public/*`: xác nhận 0 thư viện UI ngoài, 0 CDN CSS/JS ngoài, 0 file copy từ repo tham khảo.
- [x] **Step 4: Viết `README.md` ngắn gọn, rõ ràng (kèm kịch bản demo bảo vệ 5 phút)**
- [x] **Step 5: Cập nhật `docs/PROGRESS_CHECKLIST.md` (`Status: COMPLETED`) & hoàn thiện `docs/CODE_MAP.md`, commit cuối**
  `git add README.md docs/ && git commit -m "docs(cp7): complete verification, rubric audit, and README demo guide"`

---

## Session Log

| Thời gian | Checkpoint | Tóm tắt việc đã làm & kết quả kiểm chứng |
| :--- | :---: | :--- |
| 2026-12-13 | Pre-CP0 | Chuyển 20 slide & `Yeu cau BTL.pdf` vào `ref/`; người dùng đã duyệt `docs/DESIGN.md`; lập xong kế hoạch triển khai trong `docs/PROGRESS_CHECKLIST.md` và khởi tạo `docs/CODE_MAP.md`. |
| 2026-12-13 | CP0 | Hoàn tất: tạo nhánh `feat/school-grade-portal`, cài gói `server/`, kiểm chứng kết nối MySQL 8.0 (`MYSQL_OK` — Ruling: bật `allowPublicKeyRetrieval: true` cho MySQL 8.0 localhost `caching_sha256_password`). |
| 2026-12-13 | CP1 | Hoàn tất: tạo 6 bảng MySQL (`database.sql`), `db.js`, `auth.js`, `seed.js`; `npm run seed` (`SEED_OK`), `npm test` PASS 4/4 (bao gồm cascade delete & TT22). |
| 2026-12-13 | CP2 | Hoàn tất: `server.js`, `routes/api.js`, `routes/admin.js`; `npm test` PASS 8/8 (xác nhận Auth Session+JWT, chống IDOR 401/403, Grade validation & upsert, Student-User transaction sync). |
| 2026-12-13 | CP3 | Hoàn tất: EJS partials + `index.ejs` (popup 60s cookie) + `about.ejs` (liên hệ) + `style.css` (3 ngưỡng 800px/1200px) + `common.js` + đếm view ở `routes/pages.js`; `npm test` PASS 11/11. |
| 2026-12-13 | CP4 | Hoàn tất: `login.ejs`/`login.js`, `student.ejs`/`student.js` (bảng điểm theo mã + bộ lọc kỳ + bình luận công khai + `escapeHtml`), chặn IDOR trên `/student/:code`; `npm test` PASS 14/14. |
| 2026-12-13 | CP5 | Hoàn tất: `admin.ejs`/`admin.js` + `/admin` route (tổng view, CRUD HS & điểm, sửa nội dung trang, xóa bình luận & liên hệ); Ruling: thêm `--test-concurrency=1` vào `server/package.json` để tránh race condition giữa các file test trên bộ đếm `total_views` dùng chung; `npm test` PASS 15/15. |
| 2026-12-13 | CP6 | Hoàn tất: Mobile App Expo SDK 58 (`mobile/App.js`, `mobile/api.js`, 4 `mobile/screens/*.js`), lưu JWT bằng `expo-secure-store` và Server URL bằng `AsyncStorage`; `npx expo export --platform android` PASS (856 modules). |
| 2026-12-13 | CP7 | Hoàn tất: `README.md`, rà soát `-10` penalty (0 vi phạm), reviewer độc lập soát toàn bộ nhánh `feat/school-grade-portal`; đã sửa 4/4 lỗi Important theo TDD (RED→GREEN: Express 5 empty-body 400, `isValidScore` reject blank/bool, `/api/me` refresh DB live, Mobile admin fallback & reset `authorName`/`senderName`); `npm test` PASS 16/16 + Android bundle PASS (856 modules). |
