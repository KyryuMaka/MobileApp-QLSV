import "dotenv/config";
import app from "./app.js";
import { ensureDatabaseExists } from "./config/database.js";
import { sequelize, SystemSetting, Permission, RolePermission } from "./models/index.js";

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

// Đảm bảo các quyền mới bổ sung tồn tại trên MySQL hiện hành mà không cần seed lại DB
const ensureBuiltInPermissions = async () => {
  await Permission.findOrCreate({
    where: { key: "student.upload_avatar" },
    defaults: {
      key: "student.upload_avatar",
      label: "Upload / cập nhật ảnh sinh viên",
      groupName: "Sinh viên",
    },
  });

  const defaultRules = [
    { role: "super_admin", allowed: true },
    { role: "admin", allowed: true },
    { role: "lecturer", allowed: false },
    { role: "student", allowed: true },
  ];

  for (const rule of defaultRules) {
    await RolePermission.findOrCreate({
      where: { role: rule.role, permissionKey: "student.upload_avatar" },
      defaults: {
        id: `rp_upload_avatar_${rule.role}`,
        role: rule.role,
        permissionKey: "student.upload_avatar",
        allowed: rule.allowed,
      },
    });
  }
};

const startServer = async () => {
  try {
    await ensureDatabaseExists();
    await sequelize.authenticate();
    // Đảm bảo bảng system_settings & quyền mới tồn tại kể cả khi DB đã seed trước đó
    await SystemSetting.sync();
    await ensureBuiltInPermissions();
    console.log("[MySQL] Kết nối thành công tới cơ sở dữ liệu:", process.env.DB_NAME || "qlsv_db");

    app.listen(PORT, HOST, () => {
      console.log(`[Express] Backend đang chạy tại http://localhost:${PORT}/api`);
      console.log(`[Express] Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error("[Startup Error] Không thể kết nối MySQL (hãy kiểm tra XAMPP đã Start MySQL chưa):", err.message);
    process.exit(1);
  }
};

startServer();
