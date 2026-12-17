import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const AcademicWarning = sequelize.define(
  "AcademicWarning",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    studentId: { type: DataTypes.STRING(64), allowNull: false },
    semesterId: { type: DataTypes.STRING(64), allowNull: false },
    warningLevel: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    cumulativeGpa: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
    debtCredits: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    reason: { type: DataTypes.TEXT, allowNull: false },
    notifiedAt: { type: DataTypes.DATEONLY, allowNull: true },
  },
  { tableName: "academic_warnings" }
);

export default AcademicWarning;
