import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Internship = sequelize.define(
  "Internship",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    studentId: { type: DataTypes.STRING(64), allowNull: false },
    supervisorId: { type: DataTypes.STRING(64), allowNull: true },
    semesterId: { type: DataTypes.STRING(64), allowNull: false },
    company: { type: DataTypes.STRING(150), allowNull: false },
    position: { type: DataTypes.STRING(150), allowNull: false },
    companyMentor: { type: DataTypes.STRING(150), allowNull: true },
    status: { type: DataTypes.ENUM("ongoing", "completed"), allowNull: false, defaultValue: "ongoing" },
    midtermScore: { type: DataTypes.FLOAT, allowNull: true },
    finalScore: { type: DataTypes.FLOAT, allowNull: true },
  },
  { tableName: "internships" }
);

export default Internship;
