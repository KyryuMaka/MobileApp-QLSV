import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Notification = sequelize.define(
  "Notification",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    recipientUserId: { type: DataTypes.STRING(64), allowNull: true },
    senderUserId: { type: DataTypes.STRING(64), allowNull: true },
    type: {
      type: DataTypes.ENUM("general", "academic_warning", "tuition", "exam", "request"),
      allowNull: false,
      defaultValue: "general",
    },
    title: { type: DataTypes.STRING(255), allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: false },
    isRead: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: { type: DataTypes.STRING(32), allowNull: false },
  },
  { tableName: "notifications" }
);

export default Notification;
