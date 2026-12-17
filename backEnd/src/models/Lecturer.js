import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Lecturer = sequelize.define(
  "Lecturer",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    lecturerCode: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    fullName: { type: DataTypes.STRING(120), allowNull: false },
    degree: { type: DataTypes.STRING(32), allowNull: false, defaultValue: "ThS." },
    title: { type: DataTypes.STRING(80), allowNull: false, defaultValue: "Giảng viên" },
    email: { type: DataTypes.STRING(120), allowNull: true },
    phone: { type: DataTypes.STRING(32), allowNull: true },
    avatar: { type: DataTypes.STRING(500), allowNull: true },
  },
  { tableName: "lecturers" }
);

export default Lecturer;
