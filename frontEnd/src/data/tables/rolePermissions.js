// Table: role_permissions (Ma trận phân quyền RBAC theo vai trò)
// PK: id | Unique: (role, permissionKey)
export const PERMISSION_DEFINITIONS = [
  // Nhóm Sinh viên
  { key: "student.create", label: "Thêm hồ sơ sinh viên", group: "Sinh viên" },
  { key: "student.edit", label: "Sửa hồ sơ sinh viên", group: "Sinh viên" },
  { key: "student.delete", label: "Xóa hồ sơ sinh viên", group: "Sinh viên" },

  // Nhóm Giảng viên (tách bạch quyền xem với thêm / sửa / xóa)
  { key: "lecturer.view", label: "Xem danh sách giảng viên Khoa", group: "Giảng viên" },
  { key: "lecturer.create", label: "Thêm giảng viên mới", group: "Giảng viên" },
  { key: "lecturer.edit", label: "Sửa hồ sơ giảng viên", group: "Giảng viên" },
  { key: "lecturer.delete", label: "Xóa hồ sơ giảng viên", group: "Giảng viên" },

  // Nhóm Học vụ & Tài chính
  { key: "grade.edit", label: "Nhập / sửa điểm học phần", group: "Học vụ" },
  { key: "request.review", label: "Duyệt / từ chối đơn từ học vụ", group: "Học vụ" },
  { key: "warning.notify", label: "Gửi thông báo cảnh báo học vụ", group: "Học vụ" },
  { key: "finance.remind", label: "Gửi nhắc nợ học phí", group: "Tài chính" },

  // Nhóm Phân quyền & Hệ thống (tách riêng cho IT / Super Admin)
  { key: "system.manage_roles", label: "Quản lý tài khoản & điều chỉnh phân quyền", group: "Phân quyền & Hệ thống (IT)" },
  { key: "system.view_audit", label: "Xem nhật ký hệ thống (Audit Logs)", group: "Phân quyền & Hệ thống (IT)" },
];

const buildRoleRules = (role, allowedKeys, startIndex) =>
  PERMISSION_DEFINITIONS.map((perm, idx) => ({
    id: `rp${startIndex + idx}`,
    role,
    permissionKey: perm.key,
    allowed: allowedKeys.includes(perm.key),
  }));

const ALL_KEYS = PERMISSION_DEFINITIONS.map((p) => p.key);

export const ROLE_PERMISSIONS_TABLE = [
  // super_admin: Toàn quyền nghiệp vụ + độc quyền phân quyền & quản trị IT
  ...buildRoleRules("super_admin", ALL_KEYS, 1),

  // admin (BCN / Giáo vụ Khoa): Toàn quyền nghiệp vụ SV, GV, học vụ, tài chính; KHÔNG có quyền phân quyền IT
  ...buildRoleRules(
    "admin",
    [
      "student.create",
      "student.edit",
      "student.delete",
      "lecturer.view",
      "lecturer.create",
      "lecturer.edit",
      "lecturer.delete",
      "grade.edit",
      "request.review",
      "warning.notify",
      "finance.remind",
    ],
    100
  ),

  // lecturer (Giảng viên / CVHT): Chỉ xem danh sách GV, nhập điểm, duyệt đơn, gửi cảnh báo
  ...buildRoleRules(
    "lecturer",
    ["lecturer.view", "grade.edit", "request.review", "warning.notify"],
    200
  ),

  // student: Mặc định chỉ thao tác trên cổng cá nhân (IT có thể bật riêng lecturer.view nếu muốn SV tra cứu GV)
  ...buildRoleRules("student", [], 300),
];
