// Table: system_settings (Cấu hình nhận diện phần mềm & logo do Phòng IT quản trị)
// PK: key
export const SYSTEM_SETTINGS_TABLE = [
  { key: "app_logo_url", value: "", description: "Đường dẫn ảnh logo ứng dụng (upload hoặc URL)" },
  { key: "app_school_name", value: "Trường Đại Học", description: "Tên trường hiển thị trên Thẻ SV & hệ thống" },
  { key: "app_faculty_name", value: "KHOA CÔNG NGHỆ THÔNG TIN", description: "Tên khoa hiển thị trên màn Đăng nhập & Thẻ SV" },
  { key: "app_subtitle", value: "Hệ thống Quản lý & Học vụ Tích hợp", description: "Dòng mô tả phụ trên màn hình Đăng nhập" },
  { key: "app_logo_shape", value: "rounded", description: "Kiểu bo góc khung logo: rounded | circle | square" },
  { key: "app_logo_fit", value: "contain", description: "Chế độ hiển thị ảnh logo: contain | cover" },
  { key: "app_logo_bg", value: "#ffffff", description: "Màu nền khung logo (hex hoặc transparent)" },
];
