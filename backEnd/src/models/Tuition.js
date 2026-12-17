import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Tuition = sequelize.define(
  "Tuition",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    studentId: { type: DataTypes.STRING(64), allowNull: false },
    semesterId: { type: DataTypes.STRING(64), allowNull: false },
    totalFee: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    paidAmount: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    status: { type: DataTypes.ENUM("paid", "unpaid"), allowNull: false, defaultValue: "unpaid" },
    lastRemindedAt: { type: DataTypes.DATEONLY, allowNull: true },
  },
  {
    tableName: "tuitions",
    indexes: [{ unique: true, fields: ["student_id", "semester_id"] }],
  }
);

export default Tuition;
