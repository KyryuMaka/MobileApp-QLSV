import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const EventRegistration = sequelize.define(
  "EventRegistration",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    eventId: { type: DataTypes.STRING(64), allowNull: false },
    studentId: { type: DataTypes.STRING(64), allowNull: false },
    checkedIn: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    checkedInAt: { type: DataTypes.STRING(32), allowNull: true },
  },
  {
    tableName: "event_registrations",
    indexes: [{ unique: true, fields: ["event_id", "student_id"] }],
  }
);

export default EventRegistration;
