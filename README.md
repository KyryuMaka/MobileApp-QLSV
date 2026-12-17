# MobileApp-QLSV — Ứng dụng Quản lý Sinh viên & Học vụ Khoa CNTT

Ứng dụng di động đa nền tảng (Android / iOS / Web) phục vụ quản lý sinh viên, học vụ, giảng viên và điều phối nghiệp vụ cấp Khoa, xây dựng bằng **Expo / React Native** với kiến trúc phân quyền động (**RBAC**) và **26 bảng dữ liệu chuẩn quan hệ** sẵn sàng chuyển đổi lên SQL & Backend.

---

## 1. Công nghệ sử dụng

### Frontend (`frontEnd/`)
- **Framework:** Expo (`~58.1.0`), React Native (`0.88.1`), React (`19.3.0`)
- **Điều hướng:** React Navigation v7 (`@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`)
- **Giao diện:** NativeWind v4 (`tailwindcss` v3), `@expo/vector-icons` (`Ionicons`), `react-native-safe-area-context`, `react-native-reanimated`
- **Tiện ích:** Sinh mã vạch **Code 39** thuần JS cho Thẻ Sinh Viên Điện Tử (`src/utils/code39.js`), `axios` (`src/api/client.js`)

### Backend (`backEnd/`)
- **Framework:** Node.js (ESM) + Express (`^4.21.2`)
- **ORM & Database:** Sequelize (`^6.37.5`) + `mysql2` kết nối **MySQL (XAMPP)** (`utf8mb4_unicode_ci`), kèm file DDL `backEnd/sql/schema.sql` và script `npm run seed` nạp toàn bộ **26 bảng** từ dữ liệu mẫu.
- **Bảo mật & Middleware:** JWT (`jsonwebtoken`), mã hóa mật khẩu `bcryptjs`, kiểm tra quyền RBAC động (`requirePermission`) trực tiếp từ bảng `role_permissions`, `helmet`, `cors`, `morgan`.

---

## 2. Phân quyền & Tài khoản dùng thử (4 Vai trò)

Hệ thống áp dụng phân quyền theo vai trò (**RBAC**) gồm **15 quyền độc lập** có thể bật/tắt trực tiếp bởi **Super Admin (IT)** và tự động ghi nhật ký truy vết (`audit_logs`):

| Vai trò (`role`) | Tên đăng nhập | Mật khẩu | Phạm vi chính |
|---|---|---|---|
| **Super Admin (IT)** (`super_admin`) | `superadmin` | `123` | Toàn quyền nghiệp vụ như Admin + Quản trị tài khoản (tạo mới, tìm kiếm/lọc, đổi vai trò, khóa/mở khóa, reset mật khẩu, xóa), bật/tắt Ma trận quyền RBAC, xem Nhật ký IT (`audit_logs`). |
| **Ban Chủ Nhiệm / Admin** (`admin`) | `admin` | `123` | Toàn quyền nghiệp vụ Khoa: CRUD Danh mục (Học kỳ/Ngành/Môn), Lớp & CVHT, Sinh viên, Giảng viên, TKB, Lịch thi, Điểm danh, Điểm/Chuẩn đầu ra, KLTN/OJT/NCKH, Đơn từ, Cảnh báo, Học phí/Học bổng, Sự kiện, Báo cáo phân tích. |
| **Giảng viên / CVHT** (`lecturer`) | `gv_ha` | `123` | Xem sinh viên lớp cố vấn / toàn Khoa, lịch giảng dạy, điểm danh buổi học (kèm ghi chú), nhập/xóa điểm & cập nhật chuẩn đầu ra, duyệt đơn, quản lý KLTN / OJT / NCKH, gửi cảnh báo/thông báo. |
| **Sinh viên** (`student`) | `SV001`, `SV002` | `123` | Trang chủ học vụ (GPA, ĐRL, học phí), Thẻ SV điện tử mã vạch, Thời khóa biểu tuần/tháng/năm, Lịch thi, Chuyên cần, Bảng điểm & Chuẩn đầu ra, Gửi/Hủy đơn từ, Đăng ký & điểm danh sự kiện, Tra cứu Học phí/Học bổng, KLTN, OJT, NCKH, Cảnh báo học vụ, Hộp thư thông báo. |

---

## 3. Tính năng chính (24 màn hình — Full CRUD)

- **Quản lý Danh mục Đào tạo, Lớp, Sinh viên & Giảng viên:**
  - **Danh mục Đào tạo (`MasterDataScreen`):** Full CRUD **Học kỳ** (kèm đặt học kỳ hiện tại), **Chuyên ngành** và **Môn học**.
  - **Lớp Sinh Hoạt & CVHT (`ClassManagementScreen`):** Tìm kiếm, Tạo / Sửa / Xóa lớp và Phân công / Đổi Cố vấn học tập.
  - **Sinh viên (`StudentListScreen`, `StudentDetailScreen`, `StudentFormScreen`):** Tìm kiếm, lọc trạng thái/lớp/CVHT, hồ sơ đầy đủ (giới tính, ngày sinh, địa chỉ, liên hệ, mã vạch), Nhập/Sửa/Xóa điểm học phần, Cập nhật trạng thái & chi tiết chứng chỉ **Chuẩn Đầu Ra**.
  - **Giảng viên Khoa (`LecturerListScreen`):** Tìm kiếm, lọc học vị/CVHT, thống kê khối lượng giảng dạy & hướng dẫn, gọi/email, tách bạch quyền `lecturer.view` với `create`/`edit`/`delete`.
- **Học vụ cốt lõi:**
  - **Thời khóa biểu (`ScheduleScreen`):** Xem theo **Tuần** / **Tháng**, chọn nhanh **Tháng / Năm**, lọc theo Lớp (Admin), **Xếp / Sửa / Xóa buổi học** theo học kỳ.
  - **Điểm danh & Chuyên cần (`AttendanceScreen`):** Chấm `Có mặt / Trễ / Vắng` kèm ghi chú từng SV, chọn nhanh ngày & nút *Tất cả Có mặt*; sinh viên theo dõi tỉ lệ chuyên cần & cảnh báo vắng > 20%.
  - **Lịch thi Học kỳ (`ExamScheduleScreen`):** Tìm kiếm, lọc học kỳ / lớp / giữa kỳ-cuối kỳ, **Tạo / Sửa / Xóa lịch thi**.
  - **Thẻ Sinh Viên Điện Tử (`StudentIdCardScreen`):** Fit cố định trên màn hình, sinh mã vạch Code 39 từ MSSV.
- **Nghiệp vụ Khoa & Tương tác (Full CRUD + Tìm kiếm + Chế độ xem Sinh viên):**
  - **Báo cáo & Phân tích (`AnalyticsDashboardScreen`):** Mặc định 1 tháng tính đến hôm nay, chọn khoảng ngày linh động (GPA, ĐRL, học phí, chuyên cần, OJT, cảnh báo, khảo sát cựu SV từ bảng `alumniSurveys`).
  - **Hộp thư Thông báo (`NotificationsScreen`):** Gửi thông báo toàn Khoa/cá nhân, xóa thông báo; tự động đẩy thông báo kèm đúng tên người gửi khi duyệt đơn, cảnh báo, nhắc nợ, thu học phí, cấp học bổng hoặc tạo sự kiện.
  - **Khóa luận (KLTN)**, **Thực tập (OJT)**, **NCKH**: Tìm kiếm, lọc trạng thái/GVHD, Thêm / Sửa / Xóa, Chấm điểm / Nghiệm thu giải thưởng; Sinh viên xem trực tiếp đề tài của mình.
  - **Đơn từ học vụ (`RequestsScreen`):** Lọc trạng thái, tìm kiếm, SV tạo đơn & hủy đơn chờ duyệt, Khoa/GV/IT duyệt hoặc từ chối.
  - **Cảnh báo học vụ (`WarningScreen`):** Lọc học kỳ & mức cảnh báo, rà soát tự động GPA < 2.0, Thêm / Sửa / Gỡ cảnh báo & gửi thông báo.
  - **Học phí & Học bổng (`FinanceScreen`):** Lọc học kỳ & tìm kiếm, tạo khoản thu học phí, nhắc nợ, thu học phí **từng phần hoặc đóng đủ**, cấp & thu hồi học bổng.
  - **Sự kiện & Điểm rèn luyện (`EventsScreen`):** Tìm kiếm, Tạo / Sửa / Xóa sự kiện, SV đăng ký & tự điểm danh, Khoa/GV điểm danh danh sách đăng ký và **điểm danh trực tiếp (Walk-in)**.
- **Tài khoản & UX:**
  - **Quản trị IT & Phân quyền (`RoleManagementScreen`):** Tìm kiếm/lọc tài khoản, Tạo / Đổi vai trò / Khóa / Reset MK / Xóa tài khoản, Ma trận RBAC động (cập nhật tức thì lên `FacultyHubScreen`), Nhật ký IT (`audit_logs`).
  - **Thông Tin (`ProfileScreen`):** Xem hồ sơ chi tiết, danh sách quyền đang được cấp, **Đổi mật khẩu**, **Cập nhật Email & SĐT**, và **Đăng xuất**.
  - **Sticky Collapsible Header** mượt mà tại Trang Chủ Sinh viên, Nghiệp Vụ Khoa và Thông Tin.

---

## 4. Kiến trúc dữ liệu (26 bảng chuẩn quan hệ)

Toàn bộ dữ liệu tĩnh được tổ chức theo nguyên tắc **1 file = 1 table** tại `frontEnd/src/data/tables/` với khóa chính (`id` / `key`) và khóa ngoại (`FK`) đầy đủ, kết nối qua tầng service `frontEnd/src/services/api.js`:

- **Hệ thống & Phân quyền (4 bảng):** `users`, `permissions`, `rolePermissions`, `auditLogs`
- **Danh mục nền (5 bảng):** `majors`, `semesters`, `lecturers`, `classes`, `subjects`
- **Hồ sơ & Học tập (6 bảng):** `students`, `grades`, `timetables`, `attendances`, `exams`, `graduationStandards`
- **Nghiệp vụ Khoa & Tương tác (11 bảng):** `academicWarnings`, `studentRequests`, `theses`, `internships`, `scientificResearch`, `tuitions`, `scholarships`, `events`, `eventRegistrations`, `notifications`, `alumniSurveys`

---

## 5. Cấu trúc thư mục

```text
MobileApp-QLSV/
├── backEnd/                    # Backend REST API (Express + Sequelize + MySQL/XAMPP)
│   ├── .env.example            # Cấu hình DB XAMPP & JWT_SECRET
│   ├── package.json
│   ├── index.js
│   ├── sql/
│   │   └── schema.sql          # DDL tạo 26 bảng MySQL (import được qua phpMyAdmin)
│   └── src/
│       ├── app.js              # Khởi tạo Express app & mount routes
│       ├── server.js           # Kết nối MySQL & khởi chạy HTTP server
│       ├── config/database.js  # Kết nối Sequelize + tự tạo database qlsv_db
│       ├── models/             # 26 Sequelize Models + index.js (PK/FK/Associations)
│       ├── middlewares/        # auth.js (JWT), rbac.js (RBAC động), errorHandler.js
│       ├── routes/             # auth, admin, master, academic, faculty (Full CRUD + Analytics)
│       ├── seeders/            # syncDb.js & seed.js (nạp dữ liệu mẫu 26 bảng + bcrypt)
│       └── utils/helpers.js    # JOIN helpers, tính GPA/ĐRL, AuditLog, Notifications
└── frontEnd/                   # Ứng dụng Expo / React Native
    ├── App.js                  # Entry component (SafeAreaProvider + AuthProvider + AppNavigator)
    ├── package.json
    └── src/
        ├── api/
        │   └── client.js       # Cấu hình Axios kết nối Backend REST API
        ├── components/         # BarcodeView, MetricCard, StudentCard
        ├── context/            # AuthContext
        ├── data/
        │   └── tables/         # 26 file bảng dữ liệu chuẩn quan hệ + index.js
        ├── navigation/         # AppNavigator (phân luồng theo role)
        ├── screens/            # 24 màn hình giao diện
        ├── services/
        │   └── api.js          # Tầng truy vấn JOIN & CRUD (dễ chuyển sang REST API)
        └── utils/
            └── code39.js       # Bộ mã hóa mã vạch Code 39
```

---

## 6. Hướng dẫn cài đặt & chạy dự án

### Yêu cầu môi trường
- Node.js (khuyến nghị LTS 18+)
- npm
- Ứng dụng **Expo Go** trên điện thoại hoặc Android Emulator / iOS Simulator

### Các bước chạy Frontend

```bash
# 1. Di chuyển vào thư mục frontEnd
cd frontEnd

# 2. Cài đặt dependencies
npm install

# 3. Khởi động Expo dev server
npm start
```

Hoặc chạy trực tiếp theo nền tảng:

```bash
npm run android   # Chạy trên máy ảo / thiết bị Android
npm run ios       # Chạy trên iOS Simulator (macOS)
npm run web       # Chạy trên trình duyệt Web
```

### Các bước chạy Backend (Express + MySQL XAMPP)

1. Mở **XAMPP Control Panel** và bấm **Start** cho dịch vụ **MySQL** (mặc định cổng `3306`, user `root`, mật khẩu rỗng).
2. Cài thư viện, nạp 26 bảng + dữ liệu mẫu và chạy server:

```bash
cd backEnd
npm install
npm run seed    # Tự tạo DB qlsv_db, tạo 26 bảng & nạp dữ liệu mẫu (mật khẩu mặc định: 123)
npm run dev     # Khởi chạy Express tại http://localhost:3000/api
```

> Kiểm tra nhanh tại trình duyệt: `http://localhost:3000/api/health` (hoặc import file `backEnd/sql/schema.sql` trên phpMyAdmin để xem sơ đồ ERD 26 bảng).

---

## 7. Kết nối Frontend ↔ Backend (Đã hoàn tất)

- [frontEnd/src/api/client.js](frontEnd/src/api/client.js) tự động nhận diện địa chỉ máy chủ Express (`localhost:3000` trên Web/iOS, `10.0.2.2:3000` trên Android Emulator, và **tự lấy IP LAN từ Metro** khi mở trên **Expo Go điện thoại thật**). Nếu muốn chỉ định IP thủ công, tạo file `frontEnd/.env` với `EXPO_PUBLIC_API_URL=http://<IP_LAN>:3000/api`.
- [frontEnd/src/services/api.js](frontEnd/src/services/api.js) đã nối toàn bộ **102 hàm nghiệp vụ** sang Express + Sequelize + MySQL (XAMPP), kèm JWT Bearer Token và đồng bộ Ma trận quyền RBAC động.
