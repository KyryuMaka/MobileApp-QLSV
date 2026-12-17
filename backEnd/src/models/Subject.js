import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Subject = sequelize.define(
  "Subject",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    subjectCode: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(150), allowNull: false },
    credits: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 3 },
    majorId: { type: DataTypes.STRING(64), allowNull: false },
  },
  { tableName: "subjects" }
);

export default Subject;
