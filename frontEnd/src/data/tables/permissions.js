// Table: permissions (Danh mục các quyền trong hệ thống RBAC - 18 quyền)
// PK: key
export const PERMISSIONS_TABLE = [
  // Nhóm Sinh viên
  { key: "student.create", label: "Thêm hồ sơ sinh viên", groupName: "Sinh viên" },
  { key: "student.edit", label: "Sửa hồ sơ sinh viên", groupName: "Sinh viên" },
  { key: "student.delete", label: "Xóa hồ sơ sinh viên", groupName: "Sinh viên" },
  { key: "student.reset_password", label: "Reset mật khẩu tài khoản Sinh viên", groupName: "Sinh viên" },
  { key: "student.upload_avatar", label: "Upload / cập nhật ảnh sinh viên", groupName: "Sinh viên" },

  // Nhóm Giảng viên
  { key: "lecturer.view", label: "Xem danh sách giảng viên Khoa", groupName: "Giảng viên" },
  { key: "lecturer.create", label: "Thêm giảng viên mới", groupName: "Giảng viên" },
  { key: "lecturer.edit", label: "Sửa hồ sơ giảng viên", groupName: "Giảng viên" },
  { key: "lecturer.delete", label: "Xóa hồ sơ giảng viên", groupName: "Giảng viên" },
  { key: "lecturer.reset_password", label: "Reset mật khẩu tài khoản Giảng viên", groupName: "Giảng viên" },

  // Nhóm Học vụ & Tài chính
  { key: "grade.edit", label: "Nhập / sửa điểm học phần", groupName: "Học vụ" },
  { key: "attendance.manage", label: "Điểm danh buổi học", groupName: "Học vụ" },
  { key: "request.review", label: "Duyệt / từ chối đơn từ học vụ", groupName: "Học vụ" },
  { key: "warning.notify", label: "Gửi thông báo cảnh báo học vụ", groupName: "Học vụ" },
  { key: "notification.send", label: "Gửi thông báo toàn Khoa / sinh viên", groupName: "Học vụ" },
  { key: "finance.remind", label: "Quản lý học phí & nhắc nợ", groupName: "Tài chính" },

  // Nhóm Phân quyền & Hệ thống (tách riêng cho IT / Super Admin)
  { key: "system.manage_roles", label: "Quản lý tài khoản & điều chỉnh phân quyền", groupName: "Phân quyền & Hệ thống (IT)" },
  { key: "system.view_audit", label: "Xem nhật ký hệ thống (Audit Logs)", groupName: "Phân quyền & Hệ thống (IT)" },
];
