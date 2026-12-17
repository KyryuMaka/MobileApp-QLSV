import { Router } from "express";
import bcrypt from "bcryptjs";
import { Op } from "sequelize";
import {
  User,
  Student,
  Lecturer,
  RolePermission,
  Permission,
} from "../models/index.js";
import { authenticate, signAccessToken } from "../middlewares/auth.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { resolveUserDisplay, appendAuditLog } from "../utils/helpers.js";

const router = Router();

// POST /api/auth/login
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ tài khoản và mật khẩu!",
      });
    }

    const account = await User.findOne({
      where: { username: { [Op.like]: username.trim() } },
      include: [
        { model: Student, as: "student" },
        { model: Lecturer, as: "lecturer" },
      ],
    });

    if (!account) {
      return res.status(401).json({
        success: false,
        message: "Tài khoản hoặc mật khẩu không chính xác!",
      });
    }

    const isMatch = await bcrypt.compare(password, account.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Tài khoản hoặc mật khẩu không chính xác!",
      });
    }

    if (!account.isActive) {
      return res.status(403).json({
        success: false,
        message: "Tài khoản này đang bị khóa. Vui lòng liên hệ bộ phận IT (Super Admin)!",
      });
    }

    const profile = await resolveUserDisplay(account);
    const token = signAccessToken(account);

    // Lấy danh sách quyền hiện hành của role để đồng bộ lên Frontend
    const permissions =
      account.role === "super_admin"
        ? (await Permission.findAll()).map((p) => p.key)
        : (
            await RolePermission.findAll({
              where: { role: account.role, allowed: true },
            })
          ).map((rp) => rp.permissionKey);

    return res.json({
      success: true,
      token,
      permissions,
      user: {
        id: account.id,
        username: account.username,
        role: account.role,
        studentId: account.student?.id || account.studentId || null,
        studentCode:
          account.student?.studentCode ||
          (account.role === "student" ? account.username : null),
        lecturerId: account.lecturerId || null,
        name: profile.name,
        avatar: profile.avatar,
      },
    });
  })
);

// GET /api/auth/me
router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const account = req.user;
    const profile = await resolveUserDisplay(account);
    const permissions =
      account.role === "super_admin"
        ? (await Permission.findAll()).map((p) => p.key)
        : (
            await RolePermission.findAll({
              where: { role: account.role, allowed: true },
            })
          ).map((rp) => rp.permissionKey);

    res.json({
      success: true,
      permissions,
      user: {
        id: account.id,
        username: account.username,
        role: account.role,
        studentId: account.studentId || null,
        studentCode: account.student?.studentCode || null,
        lecturerId: account.lecturerId || null,
        name: profile.name,
        avatar: profile.avatar,
      },
    });
  })
);

// PUT /api/auth/change-password
router.put(
  "/change-password",
  authenticate,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    const account = req.user;

    const valid = await bcrypt.compare(currentPassword || "", account.password);
    if (!valid) {
      return res
        .status(400)
        .json({ success: false, message: "Mật khẩu hiện tại không chính xác!" });
    }
    if (!newPassword || newPassword.length < 3) {
      return res
        .status(400)
        .json({ success: false, message: "Mật khẩu mới phải có ít nhất 3 ký tự!" });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await account.update({ password: hashed });

    await appendAuditLog({
      actorUserId: account.id,
      action: "CHANGE_PASSWORD",
      targetType: "user",
      targetId: account.id,
      detail: `Tài khoản "${account.username}" tự đổi mật khẩu`,
    });

    res.json({ success: true });
  })
);

// PUT /api/auth/contact
router.put(
  "/contact",
  authenticate,
  asyncHandler(async (req, res) => {
    const { email, phone } = req.body || {};
    const account = req.user;

    if (account.studentId || account.role === "student") {
      const stu = await Student.findByPk(account.studentId);
      if (!stu) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy hồ sơ sinh viên.",
        });
      }

      // Khóa chặt email mặc định do trường cấp cho sinh viên
      if (
        email !== undefined &&
        String(email).trim() !== "" &&
        String(email).trim().toLowerCase() !== String(stu.email || "").trim().toLowerCase()
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Email sinh viên do nhà trường cấp cố định để dùng các phần mềm trong hệ sinh thái, không được phép tự thay đổi!",
        });
      }

      await stu.update({
        phone: phone !== undefined ? String(phone).trim() : stu.phone,
      });
      return res.json({ success: true, phone: stu.phone, email: stu.email });
    }

    if (account.lecturerId) {
      await Lecturer.update(
        { email: email?.trim(), phone: phone?.trim() },
        { where: { id: account.lecturerId } }
      );
      return res.json({ success: true });
    }

    return res.status(400).json({
      success: false,
      message: "Tài khoản hệ thống IT không có hồ sơ liên hệ cá nhân.",
    });
  })
);

export default router;
