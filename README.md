# MobileApp-QLSV — Hệ thống Quản lý Sinh viên & Học vụ Khoa CNTT

Ứng dụng di động đa nền tảng (**iOS / Android / Web**) phục vụ quản lý sinh viên, giảng viên, học vụ và điều phối nghiệp vụ cấp Khoa, xây dựng Full-Stack với **Expo / React Native** (Frontend) và **Express + Sequelize + MySQL/XAMPP** (Backend), hỗ trợ **29 bảng chuẩn quan hệ** (bao gồm bảng riêng `app_info`), **18 quyền RBAC động**, lưu ảnh Logo & Avatar dạng **mã Base64 Data URI trực tiếp trong MySQL (`LONGTEXT`)**, và **Tiếng Việt UTF-8 / Telex chuẩn iOS & Android**.

---

## 1. Công nghệ sử dụng

### Frontend (`frontEnd/`)
- **Framework:** Expo (`~58.1.0`), React Native (`0.88.1` — New Architecture / Fabric), React (`19.3.0`)
- **Điều hướng:** React Navigation v7 (`native-stack`, `bottom-tabs`) kết hợp `useSafeAreaInsets()` tối ưu vùng an toàn cho Home Indicator (iPhone) và thanh điều hướng Android Edge-to-Edge.
- **Giao diện:** NativeWind v4 (`tailwindcss` v3), `@expo/vector-icons` (`Ionicons`), `react-native-safe-area-context`, `react-native-reanimated`, `react-native-svg`.
- **Tiện ích & Media:**
  - `expo-image-picker`: Chọn ảnh từ thư viện / chụp camera kèm cắt ảnh trực tiếp (Upload Logo IT & Upload ảnh đại diện / thẻ sinh viên).
  - `AppTextInput`: Component nhập liệu tùy chỉnh hỗ trợ gõ **Tiếng Việt Telex / VNI** mượt mà trên iOS Fabric & Android.
  - `BarcodeView`: Vẽ mã vạch **Code 39 vector SVG** tự động co giãn theo chiều ngang khung thẻ (`src/utils/code39.js`).
  - `axios` (`src/api/client.js`): Gọi REST API thật tới Express Backend, hỗ trợ đổi IP LAN ngay trên màn Đăng nhập (`Đổi IP`) và tự nối đường dẫn ảnh `/uploads/...`.

### Backend (`backEnd/`)
- **Framework:** Node.js (ESM) + Express (`^4.21.2`)
- **ORM & Database:** Sequelize (`^6.37.5`) + `mysql2` kết nối **MySQL (XAMPP)** với `utf8mb4_unicode_ci` (`SET NAMES utf8mb4` trên mọi kết nối) và middleware chuẩn hóa chuỗi đầu vào **Unicode NFC** (đồng bộ tìm kiếm/lưu Tiếng Việt giữa iOS & MySQL).
- **Bảo mật & Lưu ảnh trong DB:** JWT (`jsonwebtoken`), mã hóa mật khẩu `bcryptjs`, phân quyền RBAC động (`requirePermission`) trực tiếp từ MySQL, tự chuyển ảnh Logo & Ảnh sinh viên thành mã **Base64 Data URI** (`data:image/...;base64,...`) lưu trực tiếp vào cột `LONGTEXT` trong MySQL (`app_info.logo_url`, `students.avatar`), `helmet`, `cors`, `morgan`.
- **SQL & Seed:** File DDL `backEnd/sql/schema.sql` (29 bảng) và script `npm run seed` nạp đồng bộ dữ liệu mẫu trực tiếp từ `frontEnd/src/data/tables/`.

---

## 2. Phân quyền RBAC (4 Vai trò • 18 Quyền động)

Bảng `users` tổng hợp toàn bộ tài khoản đăng nhập của **Phòng IT**, **Giảng viên** và **Sinh viên** (ràng buộc 1-1 `UNIQUE` + `ON DELETE CASCADE` với `lecturers` và `students`). Toàn bộ **18 quyền** có thể bật/tắt trực tiếp bởi **Super Admin (IT)** và tự động ghi truy vết vào `audit_logs`:

### Tài khoản dùng thử (sau khi chạy `npm run seed`)
| Vai trò (`role`) | Tên đăng nhập | Mật khẩu mặc định | Phạm vi chính |
|---|---|---|---|
| **Super Admin (IT)** (`super_admin`) | `superadmin` | `123` | Toàn quyền nghiệp vụ + Quản trị tài khoản, bật/tắt 18 quyền RBAC, Cài đặt IT (**Domain List**, **Upload & Chỉnh sửa Logo / Tên Trường-Khoa**), xem Nhật ký hệ thống (`audit_logs`). |
| **Ban Chủ Nhiệm / Admin** (`admin`) | `admin` | `123` | Toàn quyền nghiệp vụ Khoa: CRUD Danh mục, Lớp & CVHT, Sinh viên, Giảng viên, TKB, Lịch thi, Điểm danh, Điểm/Chuẩn đầu ra, KLTN/OJT/NCKH, Đơn từ, Cảnh báo, Học phí/Học bổng, Sự kiện, Báo cáo, Reset MK sinh viên, Upload ảnh SV. |
| **Giảng viên / CVHT** (`lecturer`) | `gv_ha`, `gv_anh`, `gv_nam` | `123` | Xem sinh viên lớp cố vấn / toàn Khoa, lịch giảng dạy, điểm danh buổi học, nhập/xóa điểm & chuẩn đầu ra, duyệt đơn, quản lý KLTN / OJT / NCKH, gửi cảnh báo & thông báo. |
| **Sinh viên** (`student`) | `SV001` – `SV006` | **Chính MSSV** (VD: `SV001`) | Trang chủ học vụ, Thẻ SV điện tử (dọc & xoay ngang quét mã), **tự upload ảnh sinh viên**, TKB tuần/tháng/năm, Lịch thi, Chuyên cần, Bảng điểm & Chuẩn đầu ra, Đơn từ, Sự kiện, Học phí/Học bổng, KLTN/OJT/NCKH, Cảnh báo, Hộp thư thông báo. |

> **Quy tắc mật khẩu & Email sinh viên:**
> - Khi **tạo mới** sinh viên hoặc **reset mật khẩu sinh viên**, mật khẩu mặc định tự động là **MSSV (`studentCode`)** của sinh viên đó.
> - Quyền reset mật khẩu được tách bạch thành 2 quyền riêng: `student.reset_password` và `lecturer.reset_password`.
> - Quyền upload ảnh sinh viên được quản trị riêng qua quyền `student.upload_avatar`.
> - **Email sinh viên** sinh tự động theo công thức `Tên + MSSV + @st.<domain>` và bị **khóa cố định** ở phía sinh viên (sinh viên chỉ được cập nhật số điện thoại, không thể tự đổi email trường cấp).

---

## 3. Tính năng nổi bật (24 màn hình • Full CRUD)

- **Quản trị IT & Cấu hình Hệ thống (`RoleManagementScreen` — 4 tab):**
  - **Tài khoản:** Tạo mới (tự lấy MSSV làm mật khẩu cho SV), tìm kiếm/lọc vai trò, đổi vai trò, khóa/mở khóa, reset mật khẩu tách nhóm SV/GV, xóa tài khoản.
  - **Quyền (RBAC):** Ma trận 18 quyền bật/tắt tức thì cho từng vai trò (`admin`, `lecturer`, `student`).
  - **Cài đặt IT:**
    - **Upload & Chỉnh sửa Logo / Nhận diện phần mềm:** Tải ảnh từ thư viện / chụp camera (cắt 1:1), chỉnh kiểu khung (*Bo góc / Tròn / Vuông*), chế độ hiển thị (*Vừa khung / Phủ kín*), màu nền, sửa *Tên Trường / Tên Khoa / Khẩu hiệu* bằng Tiếng Việt hoặc dán URL, khôi phục mặc định — tự động đồng bộ lên màn Đăng nhập & Thẻ Sinh Viên.
    - **Quản lý Danh sách Domain Email (`Domain List`):** Thêm, **Sửa** (tên miền, mô tả Tiếng Việt, đặt mặc định), Chọn mặc định và Xóa domain.
  - **Nhật ký (`Audit Logs`):** Truy vết thao tác phân quyền, reset mật khẩu, đổi domain, upload logo/ảnh.
- **Quản lý Danh mục, Lớp, Sinh viên & Giảng viên:**
  - **Danh mục Đào tạo (`MasterDataScreen`):** Full CRUD Học kỳ (kèm đặt học kỳ hiện tại), Chuyên ngành, Môn học.
  - **Lớp Sinh Hoạt & CVHT (`ClassManagementScreen`):** Tìm kiếm, CRUD lớp, gán/đổi Cố vấn học tập.
  - **Sinh viên (`StudentListScreen`, `StudentDetailScreen`, `StudentFormScreen`):**
    - Form thêm/sửa thông minh: gõ Tiếng Việt có dấu, **Upload ảnh 3:4**, chọn Lớp dạng **Select kèm tìm kiếm**, Ngày sinh tự thêm `/` định dạng `DD/MM/YYYY`, Email tự sinh theo `@st.<activeDomain>`, SĐT chọn mã quốc gia (mặc định `🇻🇳 +84`) cố định 10 chữ số tách `4-3-3` (`0123 456 789`).
    - Nhập/Sửa/Xóa điểm học phần, cập nhật Chuẩn đầu ra, Reset mật khẩu sinh viên về MSSV.
  - **Giảng viên Khoa (`LecturerListScreen`):** Tìm kiếm, lọc học vị/CVHT, thống kê khối lượng, CRUD + Reset mật khẩu giảng viên (phân quyền riêng).
- **Học vụ & Thẻ Sinh Viên:**
  - **Thẻ Sinh Viên Điện Tử (`StudentIdCardScreen`):** Fit cố định không cuộn, hiển thị Logo & tên trường/khoa từ Cài đặt IT, hỗ trợ sinh viên **tự upload/đổi ảnh thẻ**, **Barcode Code 39 vector SVG tự co giãn theo chiều ngang**, kèm chế độ **Xoay ngang quét mã** (chuẩn thẻ từ CR80 xoay 90° dọc thân máy + nút *Đổi chiều*).
  - **Thời khóa biểu (`ScheduleScreen`):** Xem theo Tuần / Tháng, chọn Tháng/Năm, xếp/sửa/xóa buổi học.
  - **Điểm danh (`AttendanceScreen`):** Chấm `Có mặt / Trễ / Vắng` kèm ghi chú, cảnh báo vắng > 20%.
  - **Lịch thi (`ExamScheduleScreen`):** Tìm kiếm, lọc học kỳ / lớp / giữa kỳ-cuối kỳ, Full CRUD.
- **Nghiệp vụ Khoa & Cổng Sinh Viên:**
  - **Báo cáo & Phân tích (`AnalyticsDashboardScreen`):** Mặc định 1 tháng tính đến hôm nay, tùy chọn khoảng ngày linh động.
  - **Hộp thư Thông báo (`NotificationsScreen`)**, **Khóa luận (KLTN)**, **Thực tập (OJT)**, **NCKH**, **Đơn từ học vụ**, **Cảnh báo học vụ** (rà soát tự động GPA < 2.0), **Học phí & Học bổng** (thu từng phần / đóng đủ), **Sự kiện & Điểm rèn luyện** (đăng ký, tự điểm danh, Walk-in).
  - **Thông Tin (`ProfileScreen`):** Sticky Collapsible Header, xem quyền hạn, Đổi mật khẩu, sinh viên tự **upload ảnh đại diện**, cập nhật SĐT (Email trường cấp được khóa cố định) và Đăng xuất.

---

## 4. Kiến trúc dữ liệu (29 bảng MySQL chuẩn quan hệ)

Dữ liệu mẫu chuẩn hóa theo nguyên tắc **1 file = 1 table** tại `frontEnd/src/data/tables/`, ánh xạ 1-1 sang **29 Sequelize Models** tại `backEnd/src/models/` và `backEnd/sql/schema.sql`:

- **Hệ thống, Phân quyền, Thông tin App & Cài đặt IT (7 bảng):** `users`, `permissions`, `role_permissions`, `audit_logs`, `email_domains`, `system_settings`, `app_info`
- **Danh mục nền (5 bảng):** `majors`, `semesters`, `lecturers`, `classes`, `subjects`
- **Hồ sơ & Học tập (6 bảng):** `students`, `grades`, `timetables`, `attendances`, `exams`, `graduation_standards`
- **Nghiệp vụ Khoa & Tương tác (11 bảng):** `academic_warnings`, `student_requests`, `theses`, `internships`, `scientific_research`, `tuitions`, `scholarships`, `events`, `event_registrations`, `notifications`, `alumni_surveys`

---

## 5. Cấu trúc thư mục

```text
MobileApp-QLSV/
├── README.md
├── backEnd/                          # Express + Sequelize + MySQL (XAMPP)
│   ├── .env.example                  # Mẫu cấu hình MySQL XAMPP & JWT_SECRET
│   ├── package.json
│   ├── index.js
│   ├── uploads/                      # Thư mục lưu file ảnh Logo & Avatar sinh viên tải lên
│   ├── sql/
│   │   └── schema.sql                # DDL tạo 28 bảng MySQL (utf8mb4_unicode_ci)
│   └── src/
│       ├── app.js                    # Express app, UTF-8/NFC middleware, static /uploads, /api/branding
│       ├── server.js                 # Kết nối MySQL, sync bảng & quyền mới, khởi chạy server
│       ├── config/database.js        # Sequelize + utf8mb4 + SET NAMES afterConnect
│       ├── models/                   # 28 Sequelize Models + index.js (Associations & FK)
│       ├── middlewares/              # auth.js (JWT), rbac.js (RBAC động), errorHandler.js
│       ├── routes/                   # auth, admin, master, academic, faculty
│       ├── seeders/                  # syncDb.js & seed.js (seed 28 bảng + bcrypt)
│       └── utils/                    # helpers.js (JOIN/GPA/Audit) & branding.js (Upload Logo/Avatar)
└── frontEnd/                         # Expo / React Native App
    ├── App.js                        # SafeAreaProvider + BrandingProvider + AuthProvider + AppNavigator
    ├── app.json                      # Cấu hình Expo & quyền expo-image-picker
    ├── .env                          # EXPO_PUBLIC_API_URL (IP LAN Backend khi test điện thoại thật)
    ├── package.json
    └── src/
        ├── api/client.js             # Axios client UTF-8, đổi IP động, resolveAssetUrl
        ├── components/               # AppLogo, AppTextInput, BarcodeView, MetricCard, StudentCard
        ├── context/                  # AuthContext, BrandingContext
        ├── data/tables/              # 28 bảng dữ liệu chuẩn quan hệ + index.js
        ├── navigation/AppNavigator.js# Điều hướng phân luồng + TabBar tự tính Safe Area
        ├── screens/                  # 24 màn hình đầy đủ nghiệp vụ
        ├── services/api.js           # 114 hàm gọi REST API & cache RBAC đồng bộ
        └── utils/                    # code39.js (Code 39) & studentPhotoPicker.js (Chọn/Chụp ảnh)
```

---

## 6. Hướng dẫn cài đặt & chạy dự án

### Yêu cầu môi trường
- **Node.js** (khuyến nghị LTS 18+) và **npm**
- **XAMPP** (đã bấm **Start MySQL** ở cổng `3306`)
- Ứng dụng **Expo Go** trên iPhone / Android (cùng mạng Wi-Fi với máy tính) hoặc Emulator / Simulator

### Bước 1: Chạy Backend (`backEnd/`)
1. Mở XAMPP Control Panel → bấm **Start** cho **MySQL**.
2. Cài đặt gói, tạo file `.env` và nạp dữ liệu mẫu **28 bảng**:
   ```bash
   cd backEnd
   npm install
   copy .env.example .env
   npm run seed
   npm run dev
   ```
   - Backend chạy tại `http://localhost:3000/api` (kiểm tra nhanh: `http://localhost:3000/api/health`).
   - Có thể kiểm tra dữ liệu trực quan tại phpMyAdmin (`http://localhost/phpmyadmin`, database `qlsv_db`).

### Bước 2: Cấu hình IP LAN & chạy Frontend (`frontEnd/`)
1. Tìm địa chỉ **IPv4 Wi-Fi** của máy tính (Windows: chạy `ipconfig` trong PowerShell/CMD, VD: `10.33.2.194` hoặc `192.168.1.x`).
2. Tạo hoặc cập nhật file `frontEnd/.env`:
   ```env
   EXPO_PUBLIC_API_URL=http://<IP_MAY_TINH>:3000/api
   ```
   *(Ngoài ra, khi đổi mạng Wi-Fi bạn có thể chạm trực tiếp vào nút **Đổi IP** ngay dưới màn hình Đăng nhập trên điện thoại mà không cần sửa code.)*
3. Khởi chạy Expo:
   ```bash
   cd frontEnd
   npm install
   npx expo start
   ```
4. Quét mã QR bằng **Expo Go** (Android) hoặc ứng dụng **Camera** (iPhone), hoặc bấm `a` / `i` / `w` để mở trên Android / iOS / Web.

### Lưu ý khi kết nối điện thoại thật trên Windows
- Máy tính và điện thoại phải kết nối **cùng một mạng Wi-Fi**.
- Nếu điện thoại báo không kết nối được cổng `3000`, hãy mở inbound port `3000` (TCP) trong **Windows Defender Firewall** hoặc chạy PowerShell (Run as Administrator):
  ```powershell
  New-NetFirewallRule -DisplayName "MobileApp-QLSV Backend 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
  ```
