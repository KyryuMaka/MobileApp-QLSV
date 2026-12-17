import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Exam = sequelize.define(
  "Exam",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    subjectId: { type: DataTypes.STRING(64), allowNull: false },
    semesterId: { type: DataTypes.STRING(64), allowNull: false },
    classId: { type: DataTypes.STRING(64), allowNull: false },
    examDate: { type: DataTypes.DATEONLY, allowNull: false },
    startTime: { type: DataTypes.STRING(10), allowNull: false },
    endTime: { type: DataTypes.STRING(10), allowNull: false },
    room: { type: DataTypes.STRING(100), allowNull: false },
    examType: { type: DataTypes.ENUM("midterm", "final"), allowNull: false, defaultValue: "final" },
    format: { type: DataTypes.STRING(120), allowNull: false, defaultValue: "Tự luận" },
  },
  { tableName: "exams" }
);

export default Exam;
