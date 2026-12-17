import jwt from "jsonwebtoken";
import { User, Student, Lecturer } from "../models/index.js";

const JWT_SECRET = process.env.JWT_SECRET || "qlsv_cntt_super_secret_key_2026";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export const signAccessToken = (user) =>
  jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
      studentId: user.studentId || null,
      lecturerId: user.lecturerId || null,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({ success: false, message: "Thiếu token xác thực (Bearer Token)." });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const account = await User.findByPk(decoded.id, {
      include: [
        { model: Student, as: "student" },
        { model: Lecturer, as: "lecturer" },
      ],
    });

    if (!account) {
      return res.status(401).json({ success: false, message: "Tài khoản không tồn tại." });
    }
    if (!account.isActive) {
      return res.status(403).json({
        success: false,
        message: "Tài khoản đang bị khóa. Vui lòng liên hệ Phòng IT!",
      });
    }

    req.user = account;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Token không hợp lệ hoặc đã hết hạn." });
  }
};
