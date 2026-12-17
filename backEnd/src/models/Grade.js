import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Grade = sequelize.define(
  "Grade",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    studentId: { type: DataTypes.STRING(64), allowNull: false },
    subjectId: { type: DataTypes.STRING(64), allowNull: false },
    semesterId: { type: DataTypes.STRING(64), allowNull: false },
    score: { type: DataTypes.FLOAT, allowNull: false },
  },
  {
    tableName: "grades",
    indexes: [{ unique: true, fields: ["student_id", "subject_id", "semester_id"] }],
  }
);

export default Grade;
