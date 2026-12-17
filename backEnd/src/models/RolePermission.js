import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const RolePermission = sequelize.define(
  "RolePermission",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    role: {
      type: DataTypes.ENUM("super_admin", "admin", "lecturer", "student"),
      allowNull: false,
    },
    permissionKey: { type: DataTypes.STRING(64), allowNull: false },
    allowed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  {
    tableName: "role_permissions",
    indexes: [{ unique: true, fields: ["role", "permission_key"] }],
  }
);

export default RolePermission;
