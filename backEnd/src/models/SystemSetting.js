import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const SystemSetting = sequelize.define(
  "SystemSetting",
  {
    key: {
      type: DataTypes.STRING(80),
      primaryKey: true,
    },
    value: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: "",
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true,
      defaultValue: "",
    },
  },
  {
    tableName: "system_settings",
  }
);

export default SystemSetting;
