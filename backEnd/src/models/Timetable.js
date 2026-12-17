import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Timetable = sequelize.define(
  "Timetable",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    classId: { type: DataTypes.STRING(64), allowNull: false },
    subjectId: { type: DataTypes.STRING(64), allowNull: false },
    lecturerId: { type: DataTypes.STRING(64), allowNull: true },
    semesterId: { type: DataTypes.STRING(64), allowNull: false },
    dayOfWeek: { type: DataTypes.INTEGER, allowNull: false },
    startTime: { type: DataTypes.STRING(10), allowNull: false },
    endTime: { type: DataTypes.STRING(10), allowNull: false },
    session: { type: DataTypes.ENUM("morning", "afternoon", "evening"), allowNull: false, defaultValue: "morning" },
    room: { type: DataTypes.STRING(100), allowNull: false },
    type: { type: DataTypes.ENUM("offline", "online"), allowNull: false, defaultValue: "offline" },
    startDate: { type: DataTypes.DATEONLY, allowNull: false },
    endDate: { type: DataTypes.DATEONLY, allowNull: false },
  },
  { tableName: "timetables" }
);

export default Timetable;
