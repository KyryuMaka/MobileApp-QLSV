import "dotenv/config";
import { Sequelize } from "sequelize";
import mysql from "mysql2/promise";

const DB_HOST = process.env.DB_HOST || "127.0.0.1";
const DB_PORT = Number(process.env.DB_PORT || 3306);
const DB_USER = process.env.DB_USER || "root";
const DB_PASS = process.env.DB_PASS ?? "";
const DB_NAME = process.env.DB_NAME || "qlsv_db";

export const ensureDatabaseExists = async () => {
  const connection = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASS,
    charset: "utf8mb4",
  });
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
  );
  await connection.end();
};

const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
  host: DB_HOST,
  port: DB_PORT,
  dialect: "mysql",
  dialectOptions: {
    charset: "utf8mb4",
  },
  timezone: "+07:00",
  logging: process.env.DB_LOGGING === "true" ? console.log : false,
  define: {
    charset: "utf8mb4",
    collate: "utf8mb4_unicode_ci",
    underscored: true,
    timestamps: false,
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  hooks: {
    afterConnect: (connection) =>
      new Promise((resolve) => {
        // Đảm bảo mọi phiên kết nối tới MySQL XAMPP luôn dùng utf8mb4 cho Tiếng Việt có dấu
        if (connection && typeof connection.query === "function") {
          connection.query("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci", () => resolve());
        } else {
          resolve();
        }
      }),
  },
});

export default sequelize;
