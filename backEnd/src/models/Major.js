import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Major = sequelize.define(
  "Major",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    code: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(150), allowNull: false },
  },
  { tableName: "majors" }
);

export default Major;
