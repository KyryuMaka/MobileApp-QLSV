import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const ScientificResearch = sequelize.define(
  "ScientificResearch",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    leadStudentId: { type: DataTypes.STRING(64), allowNull: false },
    mentorId: { type: DataTypes.STRING(64), allowNull: true },
    title: { type: DataTypes.STRING(255), allowNull: false },
    award: { type: DataTypes.STRING(255), allowNull: true, defaultValue: "Chưa nghiệm thu" },
    status: {
      type: DataTypes.ENUM("reviewing", "approved", "finished"),
      allowNull: false,
      defaultValue: "reviewing",
    },
  },
  { tableName: "scientific_research" }
);

export default ScientificResearch;
