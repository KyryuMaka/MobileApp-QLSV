import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Attendance = sequelize.define(
  "Attendance",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    timetableId: { type: DataTypes.STRING(64), allowNull: false },
    studentId: { type: DataTypes.STRING(64), allowNull: false },
    sessionDate: { type: DataTypes.DATEONLY, allowNull: false },
    status: {
      type: DataTypes.ENUM("present", "late", "absent"),
      allowNull: false,
      defaultValue: "present",
    },
    note: { type: DataTypes.STRING(255), allowNull: true, defaultValue: "" },
    recordedBy: { type: DataTypes.STRING(64), allowNull: true },
    recordedByUserId: { type: DataTypes.STRING(64), allowNull: true },
  },
  {
    tableName: "attendances",
    indexes: [{ unique: true, fields: ["timetable_id", "student_id", "session_date"] }],
  }
);

export default Attendance;
