// Table: role_permissions (Ma trận phân quyền RBAC theo vai trò)
// PK: id | Unique: (role, permissionKey)
export const PERMISSION_DEFINITIONS = [
  { key: "student.create", label: "Thêm hồ sơ sinh viên", group: "Sinh viên" },
  { key: "student.edit", label: "Sửa hồ sơ sinh viên", group: "Sinh viên" },
  { key: "student.delete", label: "Xóa hồ sơ sinh viên", group: "Sinh viên" },
  { key: "lecturer.view", label: "Xem danh sách giảng viên Khoa", group: "Giảng viên" },
  { key: "lecturer.manage", label: "Thêm / sửa / xóa giảng viên", group: "Giảng viên" },
  { key: "grade.edit", label: "Nhập / sửa điểm học phần", group: "Học vụ" },
  { key: "request.review", label: "Duyệt / từ chối đơn từ học vụ", group: "Học vụ" },
  { key: "warning.notify", label: "Gửi thông báo cảnh báo học vụ", group: "Học vụ" },
  { key: "finance.remind", label: "Gửi nhắc nợ học phí", group: "Tài chính" },
  { key: "system.manage_roles", label: "Quản lý tài khoản & phân quyền IT", group: "Hệ thống" },
  { key: "system.view_audit", label: "Xem nhật ký hệ thống (Audit Logs)", group: "Hệ thống" },
];

export const ROLE_PERMISSIONS_TABLE = [
  // super_admin: Toàn quyền hệ thống + quản trị IT
  { id: "rp1", role: "super_admin", permissionKey: "student.create", allowed: true },
  { id: "rp2", role: "super_admin", permissionKey: "student.edit", allowed: true },
  { id: "rp3", role: "super_admin", permissionKey: "student.delete", allowed: true },
  { id: "rp4", role: "super_admin", permissionKey: "grade.edit", allowed: true },
  { id: "rp5", role: "super_admin", permissionKey: "request.review", allowed: true },
  { id: "rp6", role: "super_admin", permissionKey: "warning.notify", allowed: true },
  { id: "rp7", role: "super_admin", permissionKey: "finance.remind", allowed: true },
  { id: "rp8", role: "super_admin", permissionKey: "system.manage_roles", allowed: true },
  { id: "rp9", role: "super_admin", permissionKey: "system.view_audit", allowed: true },
  { id: "rp37", role: "super_admin", permissionKey: "lecturer.view", allowed: true },
  { id: "rp38", role: "super_admin", permissionKey: "lecturer.manage", allowed: true },

  // admin (Ban Chủ nhiệm / Giáo vụ Khoa): Toàn quyền nghiệp vụ, không quản trị phân quyền IT
  { id: "rp10", role: "admin", permissionKey: "student.create", allowed: true },
  { id: "rp11", role: "admin", permissionKey: "student.edit", allowed: true },
  { id: "rp12", role: "admin", permissionKey: "student.delete", allowed: true },
  { id: "rp13", role: "admin", permissionKey: "grade.edit", allowed: true },
  { id: "rp14", role: "admin", permissionKey: "request.review", allowed: true },
  { id: "rp15", role: "admin", permissionKey: "warning.notify", allowed: true },
  { id: "rp16", role: "admin", permissionKey: "finance.remind", allowed: true },
  { id: "rp17", role: "admin", permissionKey: "system.manage_roles", allowed: false },
  { id: "rp18", role: "admin", permissionKey: "system.view_audit", allowed: false },
  { id: "rp39", role: "admin", permissionKey: "lecturer.view", allowed: true },
  { id: "rp40", role: "admin", permissionKey: "lecturer.manage", allowed: true },

  // lecturer (Giảng viên / CVHT): Nhập điểm, duyệt đơn, gửi cảnh báo; không thêm/xóa SV
  { id: "rp19", role: "lecturer", permissionKey: "student.create", allowed: false },
  { id: "rp20", role: "lecturer", permissionKey: "student.edit", allowed: false },
  { id: "rp21", role: "lecturer", permissionKey: "student.delete", allowed: false },
  { id: "rp22", role: "lecturer", permissionKey: "grade.edit", allowed: true },
  { id: "rp23", role: "lecturer", permissionKey: "request.review", allowed: true },
  { id: "rp24", role: "lecturer", permissionKey: "warning.notify", allowed: true },
  { id: "rp25", role: "lecturer", permissionKey: "finance.remind", allowed: false },
  { id: "rp26", role: "lecturer", permissionKey: "system.manage_roles", allowed: false },
  { id: "rp27", role: "lecturer", permissionKey: "system.view_audit", allowed: false },
  { id: "rp41", role: "lecturer", permissionKey: "lecturer.view", allowed: true },
  { id: "rp42", role: "lecturer", permissionKey: "lecturer.manage", allowed: false },

  // student: Chỉ thao tác trên cổng cá nhân
  { id: "rp28", role: "student", permissionKey: "student.create", allowed: false },
  { id: "rp29", role: "student", permissionKey: "student.edit", allowed: false },
  { id: "rp30", role: "student", permissionKey: "student.delete", allowed: false },
  { id: "rp31", role: "student", permissionKey: "grade.edit", allowed: false },
  { id: "rp32", role: "student", permissionKey: "request.review", allowed: false },
  { id: "rp33", role: "student", permissionKey: "warning.notify", allowed: false },
  { id: "rp34", role: "student", permissionKey: "finance.remind", allowed: false },
  { id: "rp35", role: "student", permissionKey: "system.manage_roles", allowed: false },
  { id: "rp36", role: "student", permissionKey: "system.view_audit", allowed: false },
  { id: "rp43", role: "student", permissionKey: "lecturer.view", allowed: false },
  { id: "rp44", role: "student", permissionKey: "lecturer.manage", allowed: false },
];
