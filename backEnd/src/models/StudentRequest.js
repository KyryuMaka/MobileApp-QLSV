import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const StudentRequest = sequelize.define(
  "StudentRequest",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    studentId: { type: DataTypes.STRING(64), allowNull: false },
    type: { type: DataTypes.STRING(150), allowNull: false },
    reason: { type: DataTypes.TEXT, allowNull: false },
    submittedDate: { type: DataTypes.DATEONLY, allowNull: false },
    status: {
      type: DataTypes.ENUM("pending", "approved", "rejected"),
      allowNull: false,
      defaultValue: "pending",
    },
    reviewerId: { type: DataTypes.STRING(64), allowNull: true },
    reviewerUserId: { type: DataTypes.STRING(64), allowNull: true },
  },
  { tableName: "student_requests" }
);

export default StudentRequest;
