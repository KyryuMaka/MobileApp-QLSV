import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Event = sequelize.define(
  "Event",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    semesterId: { type: DataTypes.STRING(64), allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: false },
    speaker: { type: DataTypes.STRING(150), allowNull: false },
    startAt: { type: DataTypes.STRING(32), allowNull: false },
    location: { type: DataTypes.STRING(150), allowNull: false },
    points: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
  },
  { tableName: "events" }
);

export default Event;
