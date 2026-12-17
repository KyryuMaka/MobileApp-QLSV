import { ensureDatabaseExists } from "../config/database.js";
import { sequelize } from "../models/index.js";

const run = async () => {
  try {
    await ensureDatabaseExists();
    await sequelize.authenticate();
    await sequelize.sync();
    console.log("Đã đồng bộ thành công toàn bộ 26 bảng lên MySQL!");
    process.exit(0);
  } catch (err) {
    console.error("Lỗi đồng bộ cơ sở dữ liệu:", err.message);
    process.exit(1);
  }
};

run();
