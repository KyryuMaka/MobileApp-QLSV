# MobileApp-QLSV — Ứng dụng Quản lý Sinh viên & Học vụ Khoa CNTT

Ứng dụng di động đa nền tảng (Android / iOS / Web) phục vụ quản lý sinh viên, học vụ, giảng viên và điều phối nghiệp vụ cấp Khoa, xây dựng bằng **Expo / React Native** với kiến trúc phân quyền động (**RBAC**) và **25 bảng dữ liệu chuẩn quan hệ** sẵn sàng chuyển đổi lên SQL & Backend.

---

## 1. Công nghệ sử dụng

### Frontend (`frontEnd/`)
- **Framework:** Expo (`~58.1.0`), React Native (`0.88.1`), React (`19.3.0`)
- **Điều hướng:** React Navigation v7 (`@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`)
- **Giao diện:** NativeWind v4 (`tailwindcss` v3), `@expo/vector-icons` (`Ionicons`), `react-native-safe-area-context`, `react-native-reanimated`
- **Tiện ích:** Sinh mã vạch **Code 39** thuần JS cho Thẻ Sinh Viên Điện Tử (`src/utils/code39.js`), `axios` (`src/api/client.js`)

### Backend (`backEnd/`)
- Thư mục `backEnd/` đang chuẩn bị triển khai REST API & cơ sở dữ liệu SQL ánh xạ trực tiếp từ 25 bảng dữ liệu trong `frontEnd/src/data/tables/`.

---

## 2. Phân quyền & Tài khoản dùng thử (4 Vai trò)

Hệ thống áp dụng phân quyền theo vai trò (**RBAC**) gồm **15 quyền độc lập** có thể bật/tắt trực tiếp bởi **Super Admin (IT)** và tự động ghi nhật ký truy vết (`audit_logs`):

| Vai trò (`role`) | Tên đăng nhập | Mật khẩu | Phạm vi chính |
|---|---|---|---|
| **Super Admin (IT)** (`super_admin`) | `superadmin` | `123` | Toàn quyền nghiệp vụ như Admin + Quản trị tài khoản (tạo mới, đổi vai trò, khóa/mở khóa, reset mật khẩu), bật/tắt Ma trận quyền RBAC, xem Nhật ký IT (`audit_logs`). |
| **Ban Chủ Nhiệm / Admin** (`admin`) | `admin` | `123` | Toàn quyền nghiệp vụ Khoa: CRUD sinh viên & giảng viên, nhập điểm, điểm danh, duyệt đơn, gửi cảnh báo/nhắc nợ, xem báo cáo phân tích. |
| **Giảng viên / CVHT** (`lecturer`) | `gv_ha` | `123` | Xem sinh viên lớp cố vấn / toàn Khoa, lịch giảng dạy, điểm danh buổi học, nhập điểm, duyệt đơn, theo dõi KLTN / OJT / NCKH hướng dẫn. |
| **Sinh viên** (`student`) | `SV001`, `SV002` | `123` | Trang chủ học vụ (GPA, ĐRL, học phí), Thẻ SV điện tử có mã vạch, Thời khóa biểu tuần/tháng/năm, Lịch thi, Chuyên cần, Gửi đơn từ, Đăng ký & điểm danh sự kiện, Hộp thư thông báo. |

---

## 3. Tính năng chính (23 màn hình)

- **Quản lý Sinh viên & Giảng viên:**
  - Danh sách sinh viên (tìm kiếm, lọc trạng thái, lọc theo lớp/CVHT, nhấn giữ thao tác nhanh), Hồ sơ chi tiết (Bảng điểm + nhập/sửa điểm, Thông tin liên hệ + mã vạch, Chuẩn đầu ra), Form thêm/sửa sinh viên.
  - Danh sách Giảng viên Khoa (lọc theo học vị/CVHT, thống kê khối lượng giảng dạy & hướng dẫn, gọi/email trực tiếp, tách bạch quyền `lecturer.view` với `lecturer.create` / `edit` / `delete`).
  - Quản lý Lớp sinh hoạt & Cố vấn học tập (`ClassManagementScreen`).
- **Học vụ cốt lõi:**
  - **Thời khóa biểu (`ScheduleScreen`):** Xem theo **Tuần** hoặc **Lưới Tháng**, chọn nhanh **Tháng / Năm**, tự động lọc theo khoảng ngày áp dụng của học kỳ và đánh dấu chấm xanh ngày có tiết học.
  - **Điểm danh & Chuyên cần (`AttendanceScreen`):** Giảng viên chấm `Có mặt / Trễ / Vắng` cho cả lớp theo ngày; sinh viên theo dõi tỉ lệ chuyên cần & cảnh báo vắng > 20%.
  - **Lịch thi Học kỳ (`ExamScheduleScreen`):** Lọc theo học kỳ và kỳ thi (Giữa kỳ / Cuối kỳ).
  - **Thẻ Sinh Viên Điện Tử (`StudentIdCardScreen`):** Fit cố định trên màn hình, sinh mã vạch Code 39 từ MSSV.
- **Nghiệp vụ Khoa & Tương tác:**
  - **Báo cáo & Phân tích (`AnalyticsDashboardScreen`):** Mặc định tổng hợp 1 tháng tính đến hôm nay, tùy chỉnh khoảng ngày linh động (GPA, ĐRL, học phí, chuyên cần, OJT, cảnh báo).
  - **Hộp thư Thông báo (`NotificationsScreen`):** Gửi thông báo toàn Khoa hoặc cá nhân; tự động đẩy thông báo khi duyệt đơn, gửi cảnh báo học vụ hoặc nhắc nợ học phí.
  - **Khóa luận (KLTN)**, **Thực tập (OJT)**, **Nghiên cứu khoa học (NCKH)**, **Đơn từ học vụ** (SV tạo đơn – Khoa duyệt), **Cảnh báo học vụ**, **Học phí & Học bổng**, **Sự kiện & Điểm rèn luyện**.
- **Tài khoản & UX:**
  - Màn hình **Thông Tin (`ProfileScreen`)** riêng cho mọi vai trò: xem hồ sơ chi tiết, danh sách quyền đang được cấp, **Đổi mật khẩu**, **Cập nhật Email & SĐT**, và **Đăng xuất**.
  - **Sticky Collapsible Header** mượt mà khi cuộn tại Trang Chủ Sinh viên, Nghiệp Vụ Khoa và Thông Tin.

---

## 4. Kiến trúc dữ liệu (25 bảng chuẩn quan hệ)

Toàn bộ dữ liệu tĩnh được tổ chức theo nguyên tắc **1 file = 1 table** tại `frontEnd/src/data/tables/` với khóa chính (`id` / `key`) và khóa ngoại (`FK`) đầy đủ, kết nối qua tầng service `frontEnd/src/services/api.js`:

- **Hệ thống & Phân quyền (4 bảng):** `users`, `permissions`, `rolePermissions`, `auditLogs`
- **Danh mục nền (5 bảng):** `majors`, `semesters`, `lecturers`, `classes`, `subjects`
- **Hồ sơ & Học tập (6 bảng):** `students`, `grades`, `timetables`, `attendances`, `exams`, `graduationStandards`
- **Nghiệp vụ Khoa & Tương tác (10 bảng):** `academicWarnings`, `studentRequests`, `theses`, `internships`, `scientificResearch`, `tuitions`, `scholarships`, `events`, `eventRegistrations`, `notifications`

---

## 5. Cấu trúc thư mục

```text
MobileApp-QLSV/
├── backEnd/                    # Backend API & SQL (chuẩn bị triển khai)
│   └── index.js
└── frontEnd/                   # Ứng dụng Expo / React Native
    ├── App.js                  # Entry component (SafeAreaProvider + AuthProvider + AppNavigator)
    ├── package.json
    └── src/
        ├── api/
        │   └── client.js       # Cấu hình Axios kết nối Backend REST API
        ├── components/         # BarcodeView, MetricCard, StudentCard
        ├── context/            # AuthContext
        ├── data/
        │   └── tables/         # 25 file bảng dữ liệu chuẩn quan hệ + index.js
        ├── navigation/         # AppNavigator (phân luồng theo role)
        ├── screens/            # 23 màn hình giao diện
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

---

## 7. Lộ trình giai đoạn tiếp theo (Backend & SQL)

1. Khởi tạo script `schema.sql` và `seed.sql` ánh xạ 1-1 từ 25 bảng trong `frontEnd/src/data/tables/`.
2. Xây dựng REST API (`backEnd/`) với xác thực **JWT**, mã hóa mật khẩu (`bcrypt`) và middleware kiểm tra quyền RBAC.
3. Chuyển các hàm trong `frontEnd/src/services/api.js` sang gọi API thật qua `frontEnd/src/api/client.js` (không cần thay đổi giao diện 23 màn hình).
