// Table: audit_logs (Nhật ký thao tác quản trị hệ thống cho IT / Super Admin)
// PK: id | FK: actorUserId -> users.id
export const AUDIT_LOGS_TABLE = [
  {
    id: "log1",
    actorUserId: "usr0",
    action: "INIT_RBAC",
    targetType: "system",
    targetId: "rbac",
    detail: "Khởi tạo phân quyền mặc định cho 4 vai trò (super_admin, admin, lecturer, student)",
    createdAt: "2026-11-01 08:00",
  },
  {
    id: "log2",
    actorUserId: "usr0",
    action: "ASSIGN_ROLE",
    targetType: "user",
    targetId: "usr1",
    detail: "Cấp quyền Ban Chủ Nhiệm (admin) cho tài khoản admin",
    createdAt: "2026-11-01 08:15",
  },
];
