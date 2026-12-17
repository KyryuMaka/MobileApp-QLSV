import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    username: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    password: { type: DataTypes.STRING(255), allowNull: false },
    role: {
      type: DataTypes.ENUM("super_admin", "admin", "lecturer", "student"),
      allowNull: false,
      defaultValue: "student",
    },
    lecturerId: { type: DataTypes.STRING(64), allowNull: true, unique: true },
    studentId: { type: DataTypes.STRING(64), allowNull: true, unique: true },
    displayName: { type: DataTypes.STRING(120), allowNull: true },
    avatar: { type: DataTypes.STRING(500), allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  },
  { tableName: "users" }
);

export default User;
