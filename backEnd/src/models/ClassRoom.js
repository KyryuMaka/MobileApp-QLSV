import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const ClassRoom = sequelize.define(
  "ClassRoom",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    className: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    courseYear: { type: DataTypes.STRING(64), allowNull: false },
    majorId: { type: DataTypes.STRING(64), allowNull: false },
    advisorId: { type: DataTypes.STRING(64), allowNull: true },
  },
  { tableName: "classes" }
);

export default ClassRoom;
