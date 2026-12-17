import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Thesis = sequelize.define(
  "Thesis",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    studentId: { type: DataTypes.STRING(64), allowNull: false },
    mentorId: { type: DataTypes.STRING(64), allowNull: true },
    semesterId: { type: DataTypes.STRING(64), allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: false },
    status: { type: DataTypes.ENUM("in_progress", "defended"), allowNull: false, defaultValue: "in_progress" },
    defenseDate: { type: DataTypes.DATEONLY, allowNull: true },
    councilRoom: { type: DataTypes.STRING(64), allowNull: true },
    score: { type: DataTypes.FLOAT, allowNull: true },
  },
  { tableName: "theses" }
);

export default Thesis;
