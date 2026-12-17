import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const GraduationStandard = sequelize.define(
  "GraduationStandard",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    studentId: { type: DataTypes.STRING(64), allowNull: false },
    category: { type: DataTypes.STRING(32), allowNull: false },
    title: { type: DataTypes.STRING(150), allowNull: false },
    detail: { type: DataTypes.STRING(255), allowNull: true, defaultValue: "" },
    status: { type: DataTypes.ENUM("passed", "pending"), allowNull: false, defaultValue: "pending" },
  },
  { tableName: "graduation_standards" }
);

export default GraduationStandard;
