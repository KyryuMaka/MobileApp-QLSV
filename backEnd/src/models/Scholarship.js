import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Scholarship = sequelize.define(
  "Scholarship",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    studentId: { type: DataTypes.STRING(64), allowNull: false },
    semesterId: { type: DataTypes.STRING(64), allowNull: false },
    name: { type: DataTypes.STRING(255), allowNull: false },
    amount: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
  },
  { tableName: "scholarships" }
);

export default Scholarship;
