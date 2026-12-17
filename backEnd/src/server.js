import "dotenv/config";
import app from "./app.js";
import { ensureDatabaseExists } from "./config/database.js";
import { sequelize, SystemSetting } from "./models/index.js";

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

const startServer = async () => {
  try {
    await ensureDatabaseExists();
    await sequelize.authenticate();
    // Đảm bảo bảng system_settings tồn tại kể cả khi DB đã seed trước đó
    await SystemSetting.sync();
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
