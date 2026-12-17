import { Router } from "express";
import bcrypt from "bcryptjs";
import { Op } from "sequelize";
import {
  User,
  Student,
  Lecturer,
  Permission,
  RolePermission,
  AuditLog,
  EmailDomain,
} from "../models/index.js";
import { authenticate } from "../middlewares/auth.js";
import { requirePermission, hasRolePermission } from "../middlewares/rbac.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { makeId, resolveUserDisplay, appendAuditLog } from "../utils/helpers.js";
import {
  getBrandingSettings,
  saveBrandingSettings,
  saveLogoFromBase64,
  removeUploadedLogoFile,
} from "../utils/branding.js";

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
      password,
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

    // Mật khẩu mặc định: với Sinh viên là MSSV (studentCode / username), các vai trò khác là "123"
    let fallbackPassword = "123";
    if (role === "student") {
      const linkedStu = studentId ? await Student.findByPk(studentId) : null;
      fallbackPassword = linkedStu?.studentCode || cleanUsername;
    }
    const finalPassword = (password || "").trim() || fallbackPassword;
    if (finalPassword.length < 3) {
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

    const hashedPassword = await bcrypt.hash(finalPassword, 10);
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
      defaultPassword: finalPassword,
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

// POST /api/admin/users/:id/reset-password (tách bạch quyền reset MK Sinh viên vs Giảng viên)
router.post(
  "/users/:id/reset-password",
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const requestedPassword = (req.body?.newPassword || "").trim();
    const target = await User.findByPk(id);
    if (!target) return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản." });

    const isStudentAccount = Boolean(target.studentId || target.role === "student");
    const requiredKey = isStudentAccount
      ? "student.reset_password"
      : target.lecturerId || target.role === "lecturer"
      ? "lecturer.reset_password"
      : "system.manage_roles";

    const allowed = await hasRolePermission(req.user.role, requiredKey);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: `Vai trò "${req.user.role}" không có quyền reset mật khẩu nhóm này (${requiredKey}).`,
      });
    }

    let fallbackPassword = "123";
    if (isStudentAccount) {
      const linkedStu = target.studentId ? await Student.findByPk(target.studentId) : null;
      fallbackPassword = linkedStu?.studentCode || target.username;
    }
    const finalPassword = requestedPassword || fallbackPassword;
    if (finalPassword.length < 3) {
      return res.status(400).json({ success: false, message: "Mật khẩu mới phải có ít nhất 3 ký tự!" });
    }

    const hashed = await bcrypt.hash(finalPassword, 10);
    await target.update({ password: hashed });
    await appendAuditLog({
      actorUserId: req.user.id,
      action:
        requiredKey === "student.reset_password"
          ? "RESET_STUDENT_PASSWORD"
          : requiredKey === "lecturer.reset_password"
          ? "RESET_LECTURER_PASSWORD"
          : "RESET_PASSWORD",
      targetType: "user",
      targetId: id,
      detail: `Đặt lại mật khẩu cho tài khoản "${target.username}" (${target.role}) về "${finalPassword}"`,
    });
    res.json({
      success: true,
      defaultPassword: finalPassword,
      message: `Mật khẩu của ${target.username} đã đặt về "${finalPassword}".`,
    });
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

// ================= IT SETTINGS: DANH MỤC DOMAIN EMAIL PHẦN MỀM =================
// GET /api/admin/domains (mọi user đã đăng nhập có thể đọc để form tạo SV tự lấy domain mặc định)
router.get(
  "/domains",
  authenticate,
  asyncHandler(async (_req, res) => {
    const domains = await EmailDomain.findAll({
      order: [
        ["isDefault", "DESC"],
        ["domain", "ASC"],
      ],
    });
    res.json(domains);
  })
);

// POST /api/admin/domains
router.post(
  "/domains",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const raw = (req.body?.domain || "").trim().toLowerCase().replace(/^@?(st\.)?/i, "");
    const label = (req.body?.label || "").trim();
    const isDefault = Boolean(req.body?.isDefault);

    if (!raw || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(raw)) {
      return res.status(400).json({
        success: false,
        message: "Tên miền không hợp lệ! Ví dụ hợp lệ: university.edu.vn",
      });
    }

    if (isDefault) {
      await EmailDomain.update({ isDefault: false }, { where: {} });
    }

    const exists = await EmailDomain.findOne({ where: { domain: raw } });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: `Tên miền "${raw}" đã tồn tại trong danh sách!`,
      });
    }

    const created = await EmailDomain.create({
      id: makeId("dom"),
      domain: raw,
      label: label || `Tên miền ${raw}`,
      isDefault,
    });

    await appendAuditLog({
      actorUserId: req.user.id,
      action: "CREATE_EMAIL_DOMAIN",
      targetType: "email_domain",
      targetId: created.id,
      detail: `Thêm tên miền email phần mềm "${created.domain}"`,
    });

    res.status(201).json({ success: true, domain: created });
  })
);

// PUT /api/admin/domains/:id (Chỉnh sửa tên miền, mô tả & trạng thái mặc định)
router.put(
  "/domains/:id",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const target = await EmailDomain.findByPk(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: "Không tìm thấy tên miền." });
    }

    const raw = (req.body?.domain ?? target.domain)
      .trim()
      .toLowerCase()
      .replace(/^@?(st\.)?/i, "");
    const label =
      req.body?.label !== undefined ? String(req.body.label).trim() : target.label;

    if (!raw || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(raw)) {
      return res.status(400).json({
        success: false,
        message: "Tên miền không hợp lệ! Ví dụ hợp lệ: university.edu.vn",
      });
    }

    const duplicate = await EmailDomain.findOne({
      where: { domain: raw, id: { [Op.ne]: target.id } },
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `Tên miền "${raw}" đã tồn tại trong danh sách!`,
      });
    }

    const wantDefault =
      req.body?.isDefault !== undefined ? Boolean(req.body.isDefault) : target.isDefault;
    if (wantDefault && !target.isDefault) {
      await EmailDomain.update({ isDefault: false }, { where: {} });
    }
    const nextDefault = target.isDefault ? true : wantDefault;

    const oldDomain = target.domain;
    await target.update({
      domain: raw,
      label: label || `Tên miền ${raw}`,
      isDefault: nextDefault,
    });

    await appendAuditLog({
      actorUserId: req.user.id,
      action: "UPDATE_EMAIL_DOMAIN",
      targetType: "email_domain",
      targetId: target.id,
      detail: `Cập nhật tên miền email "${oldDomain}" → "${target.domain}" (${target.label})`,
    });

    res.json({ success: true, domain: target });
  })
);

// PATCH /api/admin/domains/:id/set-default
router.patch(
  "/domains/:id/set-default",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const target = await EmailDomain.findByPk(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: "Không tìm thấy tên miền." });
    }
    await EmailDomain.update({ isDefault: false }, { where: {} });
    await target.update({ isDefault: true });

    await appendAuditLog({
      actorUserId: req.user.id,
      action: "SET_DEFAULT_DOMAIN",
      targetType: "email_domain",
      targetId: target.id,
      detail: `Đặt tên miền mặc định phần mềm thành "@st.${target.domain}"`,
    });

    res.json({ success: true, domain: target });
  })
);

// DELETE /api/admin/domains/:id
router.delete(
  "/domains/:id",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const target = await EmailDomain.findByPk(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: "Không tìm thấy tên miền." });
    }
    if (target.isDefault) {
      return res.status(400).json({
        success: false,
        message: "Không thể xóa tên miền đang được đặt làm mặc định! Hãy chọn tên miền khác trước.",
      });
    }
    await target.destroy();
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "DELETE_EMAIL_DOMAIN",
      targetType: "email_domain",
      targetId: target.id,
      detail: `Xóa tên miền email "${target.domain}"`,
    });
    res.json({ success: true });
  })
);

// ================= IT SETTINGS: BẢNG APP_INFO (THÔNG TIN APP & LOGO BASE64) =================
// GET /api/admin/branding & /api/admin/app-info
router.get(
  "/branding",
  authenticate,
  asyncHandler(async (_req, res) => {
    const branding = await getBrandingSettings();
    res.json(branding);
  })
);
router.get(
  "/app-info",
  authenticate,
  asyncHandler(async (_req, res) => {
    const info = await getBrandingSettings();
    res.json(info);
  })
);

// POST /api/admin/branding/logo (Chuyển ảnh sang mã Base64 Data URI và lưu trực tiếp vào MySQL app_info.logo_url)
router.post(
  "/branding/logo",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const { imageBase64, mimeType } = req.body || {};
    try {
      const branding = await saveLogoFromBase64(imageBase64, mimeType);
      await appendAuditLog({
        actorUserId: req.user.id,
        action: "UPLOAD_APP_LOGO",
        targetType: "app_info",
        targetId: "default",
        detail: `Tải lên ảnh logo phần mềm (lưu mã Base64 trực tiếp trong MySQL app_info)`,
      });
      res.status(201).json({ success: true, branding });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  })
);

const handleUpdateAppInfo = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const prev = await getBrandingSettings();

  if (
    body.logoUrl !== undefined &&
    body.logoUrl !== prev.logoUrl &&
    prev.logoUrl?.startsWith("/uploads/")
  ) {
    removeUploadedLogoFile(prev.logoUrl);
  }

  const branding = await saveBrandingSettings({
    appName: body.appName,
    shortName: body.shortName,
    schoolName: body.schoolName,
    facultyName: body.facultyName,
    subtitle: body.subtitle,
    version: body.version,
    logoUrl: body.logoUrl,
    logoShape: body.logoShape,
    logoFit: body.logoFit,
    logoBg: body.logoBg,
    supportEmail: body.supportEmail,
    supportPhone: body.supportPhone,
    address: body.address,
    website: body.website,
    copyright: body.copyright,
  });

  await appendAuditLog({
    actorUserId: req.user.id,
    action: "UPDATE_APP_INFO",
    targetType: "app_info",
    targetId: "default",
    detail: `Cập nhật thông tin ứng dụng: ${branding.appName} v${branding.version} (${branding.facultyName})`,
  });

  res.json({ success: true, branding, appInfo: branding });
});

// PUT /api/admin/branding & /api/admin/app-info
router.put("/branding", authenticate, requirePermission("system.manage_roles"), handleUpdateAppInfo);
router.put("/app-info", authenticate, requirePermission("system.manage_roles"), handleUpdateAppInfo);

// DELETE /api/admin/branding/logo (Khôi phục logo mặc định)
router.delete(
  "/branding/logo",
  authenticate,
  requirePermission("system.manage_roles"),
  asyncHandler(async (req, res) => {
    const prev = await getBrandingSettings();
    if (prev.logoUrl?.startsWith("/uploads/")) {
      removeUploadedLogoFile(prev.logoUrl);
    }
    const branding = await saveBrandingSettings({ logoUrl: "" });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "RESET_APP_LOGO",
      targetType: "app_info",
      targetId: "default",
      detail: "Khôi phục logo phần mềm về biểu tượng mặc định",
    });
    res.json({ success: true, branding });
  })
);

export default router;
