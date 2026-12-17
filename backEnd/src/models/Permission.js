import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Permission = sequelize.define(
  "Permission",
  {
    key: { type: DataTypes.STRING(64), primaryKey: true },
    label: { type: DataTypes.STRING(150), allowNull: false },
    groupName: { type: DataTypes.STRING(100), allowNull: false },
  },
  { tableName: "permissions" }
);

export default Permission;
