import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const AppInfo = sequelize.define(
  "AppInfo",
  {
    id: {
      type: DataTypes.STRING(32),
      primaryKey: true,
      defaultValue: "default",
    },
    appName: {
      type: DataTypes.STRING(150),
      allowNull: false,
      defaultValue: "Hệ thống Quản lý Sinh viên Khoa CNTT",
    },
    shortName: {
      type: DataTypes.STRING(60),
      allowNull: false,
      defaultValue: "QLSV-CNTT",
    },
    schoolName: {
      type: DataTypes.STRING(150),
      allowNull: false,
      defaultValue: "Trường Đại Học",
    },
    facultyName: {
      type: DataTypes.STRING(150),
      allowNull: false,
      defaultValue: "KHOA CÔNG NGHỆ THÔNG TIN",
    },
    subtitle: {
      type: DataTypes.STRING(255),
      allowNull: true,
      defaultValue: "Hệ thống Quản lý & Học vụ Tích hợp",
    },
    version: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: "1.0.0",
    },
    // LONGTEXT lưu trực tiếp mã Base64 Data URI (data:image/...;base64,...) hoặc URL ảnh ngoài
    logoUrl: {
      type: DataTypes.TEXT("long"),
      allowNull: false,
      defaultValue: "",
    },
    logoShape: {
      type: DataTypes.ENUM("rounded", "circle", "square"),
      allowNull: false,
      defaultValue: "rounded",
    },
    logoFit: {
      type: DataTypes.ENUM("contain", "cover"),
      allowNull: false,
      defaultValue: "contain",
    },
    logoBg: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: "#ffffff",
    },
    supportEmail: {
      type: DataTypes.STRING(150),
      allowNull: true,
      defaultValue: "hotro.cntt@university.edu.vn",
    },
    supportPhone: {
      type: DataTypes.STRING(40),
      allowNull: true,
      defaultValue: "028 3800 1234",
    },
    address: {
      type: DataTypes.STRING(255),
      allowNull: true,
      defaultValue: "Khu đô thị Đại học, TP. Hồ Chí Minh",
    },
    website: {
      type: DataTypes.STRING(255),
      allowNull: true,
      defaultValue: "https://fit.university.edu.vn",
    },
    copyright: {
      type: DataTypes.STRING(255),
      allowNull: true,
      defaultValue: "© 2026 Khoa Công nghệ Thông tin",
    },
    updatedAt: {
      type: DataTypes.STRING(32),
      allowNull: true,
    },
  },
  {
    tableName: "app_info",
  }
);

export default AppInfo;
