import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Student = sequelize.define(
  "Student",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    studentCode: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    fullName: { type: DataTypes.STRING(120), allowNull: false },
    gender: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "Nam" },
    dob: { type: DataTypes.DATEONLY, allowNull: true },
    email: { type: DataTypes.STRING(120), allowNull: true },
    phone: { type: DataTypes.STRING(32), allowNull: true },
    address: { type: DataTypes.STRING(255), allowNull: true },
    classId: { type: DataTypes.STRING(64), allowNull: false },
    status: {
      type: DataTypes.ENUM("active", "on_leave", "graduated"),
      allowNull: false,
      defaultValue: "active",
    },
    avatar: { type: DataTypes.TEXT("long"), allowNull: true },
  },
  { tableName: "students" }
);

export default Student;
