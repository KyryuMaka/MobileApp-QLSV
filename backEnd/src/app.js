import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { sequelize } from "./models/index.js";
import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import masterRoutes from "./routes/master.routes.js";
import academicRoutes from "./routes/academic.routes.js";
import facultyRoutes from "./routes/faculty.routes.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { UPLOADS_DIR, getBrandingSettings } from "./utils/branding.js";

const app = express();

// Chuẩn hóa mọi chuỗi Tiếng Việt đầu vào về Unicode NFC chuẩn (tránh lệch NFD trên iOS khi tìm kiếm MySQL)
const normalizeUnicodeNFC = (val) => {
  if (typeof val === "string") return val.normalize("NFC");
  if (Array.isArray(val)) return val.map(normalizeUnicodeNFC);
  if (val && typeof val === "object") {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = normalizeUnicodeNFC(v);
    }
    return out;
  }
  return val;
};

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(UPLOADS_DIR));
app.use((req, res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = normalizeUnicodeNFC(req.body);
  }
  if (req.query && typeof req.query === "object") {
    for (const key of Object.keys(req.query)) {
      if (typeof req.query[key] === "string") {
        req.query[key] = req.query[key].normalize("NFC");
      }
    }
  }
  next();
});
app.use(morgan("dev"));

// Health check
app.get("/api/health", async (_req, res) => {
  try {
    await sequelize.authenticate();
    res.json({
      success: true,
      service: "MobileApp-QLSV API",
      database: "MySQL connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      service: "MobileApp-QLSV API",
      database: "MySQL disconnected",
      error: err.message,
    });
  }
});

// Public App Info & Branding (màn Đăng nhập đọc logo & thông tin app từ bảng app_info trước khi đăng nhập)
app.get("/api/branding", async (_req, res) => {
  const branding = await getBrandingSettings();
  res.json(branding);
});
app.get("/api/app-info", async (_req, res) => {
  const appInfo = await getBrandingSettings();
  res.json(appInfo);
});

// Mount toàn bộ REST API Routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api", masterRoutes);
app.use("/api", academicRoutes);
app.use("/api", facultyRoutes);

// 404 fallback
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Không tìm thấy API endpoint: ${req.method} ${req.originalUrl}`,
  });
});

// Global error handler
app.use(errorHandler);

export default app;
