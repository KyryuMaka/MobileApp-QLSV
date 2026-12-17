import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const AlumniSurvey = sequelize.define(
  "AlumniSurvey",
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    semesterId: { type: DataTypes.STRING(64), allowNull: false },
    surveyYear: { type: DataTypes.INTEGER, allowNull: false },
    surveyDate: { type: DataTypes.DATEONLY, allowNull: false },
    sampleSize: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    rightField: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    otherField: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    postGrad: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  },
  { tableName: "alumni_surveys" }
);

export default AlumniSurvey;
