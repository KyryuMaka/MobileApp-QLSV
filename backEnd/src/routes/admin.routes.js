import { Router } from "express";
import bcrypt from "bcryptjs";
import {
  User,
  Student,
  Lecturer,
  Permission,
  RolePermission,
  AuditLog,
} from "../models/index.js";
import { authenticate } from "../middlewares/auth.js";
import { requirePermission } from "../middlewares/rbac.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { makeId, resolveUserDisplay, appendAuditLog } from "../utils/helpers.js";

const router = Router();

// GET /api/admin/permissions (mọi user đăng nhập đều có thể đọc danh mục quyền để hiển thị trang Profile/RBAC)
router.get(
  "/permissions",
  authenticate,
  asyncHandler(async (_req, res) => {
    const [definitions, matrix] = await Promise.all([
      Permission.findAll(),
      RolePermission.findAll(),
    ]);
    res.json({
      definitions: definitions.map((p) => ({
        key: p.key,
        label: p.label,
        groupName: p.groupName,
        group: p.groupName,
      })),
      matrix,
    });
  })
);

// PATCH /api/admin/permissions/toggle
router.patch(
  "/permissions/toggle",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const { role, permissionKey } = req.body || {};
    if (role === "super_admin") {
      return res.status(400).json({
        success: false,
        message: "Không thể tắt quyền của vai trò Super Admin!",
      });
    }

    const existing = await RolePermission.findOne({ where: { role, permissionKey } });
    let nextAllowed = true;
    if (existing) {
      nextAllowed = !existing.allowed;
      await existing.update({ allowed: nextAllowed });
    } else {
      await RolePermission.create({
        id: makeId("rp"),
        role,
        permissionKey,
        allowed: true,
      });
    }

    await appendAuditLog({
      actorUserId: req.user.id,
      action: "UPDATE_PERMISSION",
      targetType: "role",
      targetId: role,
      detail: `${nextAllowed ? "Bật" : "Tắt"} quyền "${permissionKey}" cho vai trò ${role}`,
    });

    res.json({ success: true, allowed: nextAllowed });
  })
);

// GET /api/admin/users
router.get(
  "/users",
  authenticate,
  asyncHandler(async (_req, res) => {
    const users = await User.findAll({
      include: [
        { model: Student, as: "student" },
        { model: Lecturer, as: "lecturer" },
      ],
    });
    const list = await Promise.all(
      users.map(async (u) => {
        const profile = await resolveUserDisplay(u);
        return {
          id: u.id,
          username: u.username,
          role: u.role,
          isActive: u.isActive,
          studentId: u.studentId,
          lecturerId: u.lecturerId,
          name: profile.name,
          code: profile.code,
          avatar: profile.avatar,
        };
      })
    );
    res.json(list);
  })
);

// POST /api/admin/users
router.post(
  "/users",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const {
      username,
      password = "123",
      role = "student",
      studentId = null,
      lecturerId = null,
      displayName = null,
    } = req.body || {};

    const cleanUsername = (username || "").trim();
    if (!cleanUsername) {
      return res
        .status(400)
        .json({ success: false, message: "Tên đăng nhập không được để trống!" });
    }
    if (!password || password.length < 3) {
      return res
        .status(400)
        .json({ success: false, message: "Mật khẩu phải có ít nhất 3 ký tự!" });
    }

    const exists = await User.findOne({ where: { username: cleanUsername } });
    if (exists) {
      return res
        .status(409)
        .json({ success: false, message: `Tên đăng nhập "${cleanUsername}" đã tồn tại!` });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const created = await User.create({
      id: makeId("usr"),
      username: cleanUsername,
      password: hashedPassword,
      role,
      lecturerId: role === "lecturer" || role === "admin" ? lecturerId || null : null,
      studentId: role === "student" ? studentId || null : null,
      displayName: displayName?.trim() || null,
      avatar: null,
      isActive: true,
    });

    await appendAuditLog({
      actorUserId: req.user.id,
      action: "CREATE_USER",
      targetType: "user",
      targetId: created.id,
      detail: `Tạo tài khoản mới "${created.username}" với vai trò ${created.role}`,
    });

    const profile = await resolveUserDisplay(created);
    res.status(201).json({
      success: true,
      user: {
        id: created.id,
        username: created.username,
        role: created.role,
        isActive: created.isActive,
        studentId: created.studentId,
        lecturerId: created.lecturerId,
        name: profile.name,
        code: profile.code,
        avatar: profile.avatar,
      },
    });
  })
);

// PATCH /api/admin/users/:id/role
router.patch(
  "/users/:id/role",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { role: newRole } = req.body || {};
    if (id === req.user.id && newRole !== "super_admin") {
      return res.status(400).json({
        success: false,
        message: "Không thể tự hạ quyền Super Admin của chính mình!",
      });
    }
    const target = await User.findByPk(id);
    if (!target) return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản." });

    const oldRole = target.role;
    await target.update({ role: newRole });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "UPDATE_ROLE",
      targetType: "user",
      targetId: id,
      detail: `Đổi vai trò tài khoản "${target.username}" từ ${oldRole} → ${newRole}`,
    });
    res.json({ success: true });
  })
);

// PATCH /api/admin/users/:id/toggle-active
router.patch(
  "/users/:id/toggle-active",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (id === req.user.id) {
      return res
        .status(400)
        .json({ success: false, message: "Không thể tự khóa tài khoản đang đăng nhập!" });
    }
    const target = await User.findByPk(id);
    if (!target) return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản." });

    const nextActive = !target.isActive;
    await target.update({ isActive: nextActive });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: nextActive ? "UNLOCK_USER" : "LOCK_USER",
      targetType: "user",
      targetId: id,
      detail: `${nextActive ? "Mở khóa" : "Khóa"} tài khoản "${target.username}"`,
    });
    res.json({ success: true, isActive: nextActive });
  })
);

// POST /api/admin/users/:id/reset-password
router.post(
  "/users/:id/reset-password",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { newPassword = "123" } = req.body || {};
    const target = await User.findByPk(id);
    if (!target) return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản." });

    const hashed = await bcrypt.hash(newPassword, 10);
    await target.update({ password: hashed });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "RESET_PASSWORD",
      targetType: "user",
      targetId: id,
      detail: `Đặt lại mật khẩu mặc định cho tài khoản "${target.username}"`,
    });
    res.json({ success: true });
  })
);

// DELETE /api/admin/users/:id
router.delete(
  "/users/:id",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (id === req.user.id) {
      return res
        .status(400)
        .json({ success: false, message: "Không thể tự xóa tài khoản đang đăng nhập!" });
    }
    const target = await User.findByPk(id);
    if (!target) return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản." });

    await target.destroy();
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "DELETE_USER",
      targetType: "user",
      targetId: id,
      detail: `Xóa tài khoản "${target.username}" (${target.role})`,
    });
    res.json({ success: true });
  })
);

// GET /api/admin/audit-logs
router.get(
  "/audit-logs",
  authenticate,
  requirePermission("system.view_audit"),
  asyncHandler(async (_req, res) => {
    const logs = await AuditLog.findAll({
      include: [
        {
          model: User,
          as: "actor",
          include: [
            { model: Student, as: "student" },
            { model: Lecturer, as: "lecturer" },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: 200,
    });
    const list = await Promise.all(
      logs.map(async (log) => {
        const actorProfile = await resolveUserDisplay(log.actor);
        return {
          ...log.toJSON(),
          actorName: actorProfile.name,
          actorUsername: log.actor?.username || "system",
        };
      })
    );
    res.json(list);
  })
);

export default router;
