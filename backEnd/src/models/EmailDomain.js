import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const EmailDomain = sequelize.define(
  "EmailDomain",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    domain: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    label: { type: DataTypes.STRING(150), allowNull: true, defaultValue: "" },
    isDefault: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { tableName: "email_domains" }
);

export default EmailDomain;
