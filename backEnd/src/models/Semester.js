import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Semester = sequelize.define(
  "Semester",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    code: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(150), allowNull: false },
    startDate: { type: DataTypes.DATEONLY, allowNull: false },
    endDate: { type: DataTypes.DATEONLY, allowNull: false },
    isCurrent: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { tableName: "semesters" }
);

export default Semester;
