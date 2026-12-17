import "dotenv/config";
import app from "./app.js";
import { ensureDatabaseExists } from "./config/database.js";
import { sequelize, SystemSetting, AppInfo, Permission, RolePermission } from "./models/index.js";
import { ensureAppInfoInitialized } from "./utils/branding.js";

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

// Đảm bảo các cột ảnh trong DB hiện có đều là LONGTEXT để lưu trực tiếp mã ảnh Base64
const ensureLongTextMediaColumns = async () => {
  try {
    await sequelize.query("ALTER TABLE `students` MODIFY COLUMN `avatar` LONGTEXT NULL;");
  } catch {
    // Bỏ qua nếu bảng chưa tồn tại hoặc đã là LONGTEXT
  }
  try {
    await sequelize.query("ALTER TABLE `app_info` MODIFY COLUMN `logo_url` LONGTEXT NOT NULL;");
  } catch {
    // Bỏ qua nếu đã là LONGTEXT
  }
};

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
    // Đảm bảo các bảng mới & cột LONGTEXT lưu Base64 tồn tại mà không cần chạy lại seed
    await SystemSetting.sync();
    await AppInfo.sync();
    await ensureLongTextMediaColumns();
    await ensureAppInfoInitialized();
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
