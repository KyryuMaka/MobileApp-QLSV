import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const AuditLog = sequelize.define(
  "AuditLog",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    actorUserId: { type: DataTypes.STRING(64), allowNull: true },
    action: { type: DataTypes.STRING(64), allowNull: false },
    targetType: { type: DataTypes.STRING(64), allowNull: false },
    targetId: { type: DataTypes.STRING(64), allowNull: true },
    detail: { type: DataTypes.TEXT, allowNull: false },
    createdAt: { type: DataTypes.STRING(32), allowNull: false },
  },
  { tableName: "audit_logs" }
);

export default AuditLog;
