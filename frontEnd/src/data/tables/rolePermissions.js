// Table: role_permissions (Bảng liên kết Vai trò <-> Quyền RBAC)
// PK: id | Unique: (role, permissionKey) | FK: permissionKey -> permissions.key
import { PERMISSIONS_TABLE } from "./permissions.js";

const buildRoleRules = (role, allowedKeys, startIndex) =>
  PERMISSIONS_TABLE.map((perm, idx) => ({
    id: `rp${startIndex + idx}`,
    role,
    permissionKey: perm.key,
    allowed: allowedKeys.includes(perm.key),
  }));

const ALL_KEYS = PERMISSIONS_TABLE.map((p) => p.key);

export const ROLE_PERMISSIONS_TABLE = [
  // super_admin (IT): Toàn quyền nghiệp vụ + độc quyền phân quyền + reset MK cả SV & GV
  ...buildRoleRules("super_admin", ALL_KEYS, 1),

  // admin (BCN / Giáo vụ Khoa): Toàn quyền nghiệp vụ + reset MK Sinh viên; reset MK Giảng viên mặc định dành cho IT (có thể bật lại)
  ...buildRoleRules(
    "admin",
    [
      "student.create",
      "student.edit",
      "student.delete",
      "student.reset_password",
      "student.upload_avatar",
      "lecturer.view",
      "lecturer.create",
      "lecturer.edit",
      "lecturer.delete",
      "grade.edit",
      "attendance.manage",
      "request.review",
      "warning.notify",
      "notification.send",
      "finance.remind",
    ],
    100
  ),

  // lecturer (Giảng viên / CVHT): Xem DS GV, nhập điểm, điểm danh, duyệt đơn, gửi cảnh báo/thông báo (IT có thể bật thêm student.reset_password)
  ...buildRoleRules(
    "lecturer",
    [
      "lecturer.view",
      "grade.edit",
      "attendance.manage",
      "request.review",
      "warning.notify",
      "notification.send",
    ],
    200
  ),

  // student: Mặc định cho phép tự upload ảnh sinh viên trên cổng cá nhân (IT có thể bật/tắt quyền này)
  ...buildRoleRules("student", ["student.upload_avatar"], 300),
];
