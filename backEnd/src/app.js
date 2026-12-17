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

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "2mb" }));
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
