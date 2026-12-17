import { Router } from "express";
import bcrypt from "bcryptjs";
import {
  sequelize,
  Major,
  Semester,
  Subject,
  Lecturer,
  ClassRoom,
  Student,
  Grade,
  Timetable,
  Exam,
  Tuition,
  Thesis,
  Internship,
  ScientificResearch,
  User,
} from "../models/index.js";
import { authenticate } from "../middlewares/auth.js";
import { requirePermission } from "../middlewares/rbac.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { makeId, formatLecturer, appendAuditLog } from "../utils/helpers.js";

const router = Router();

// ================= MAJORS =================
router.get(
  "/majors",
  authenticate,
  asyncHandler(async (_req, res) => {
    const [majors, classes, subjects] = await Promise.all([
      Major.findAll(),
      ClassRoom.findAll({ attributes: ["id", "majorId"] }),
      Subject.findAll({ attributes: ["id", "majorId"] }),
    ]);
    res.json(
      majors.map((m) => ({
        ...m.toJSON(),
        classCount: classes.filter((c) => c.majorId === m.id).length,
        subjectCount: subjects.filter((s) => s.majorId === m.id).length,
      }))
    );
  })
);

router.post(
  "/majors",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const code = (req.body.code || "").trim().toUpperCase();
    const name = (req.body.name || "").trim();
    if (!code || !name) {
      return res.status(400).json({ success: false, message: "Mã ngành và tên không được để trống!" });
    }
    const created = await Major.create({ id: makeId("maj"), code, name });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "CREATE_MAJOR",
      targetType: "major",
      targetId: created.id,
      detail: `Thêm chuyên ngành ${code} - ${name}`,
    });
    res.status(201).json({ success: true, major: created });
  })
);

router.put(
  "/majors/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await Major.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy chuyên ngành." });
    const code = (req.body.code ?? existing.code).trim().toUpperCase();
    const name = (req.body.name ?? existing.name).trim();
    await existing.update({ code, name });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "UPDATE_MAJOR",
      targetType: "major",
      targetId: existing.id,
      detail: `Cập nhật chuyên ngành ${code} - ${name}`,
    });
    res.json({ success: true });
  })
);

router.delete(
  "/majors/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await Major.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy chuyên ngành." });
    const [clsCount, subCount] = await Promise.all([
      ClassRoom.count({ where: { majorId: existing.id } }),
      Subject.count({ where: { majorId: existing.id } }),
    ]);
    if (clsCount > 0 || subCount > 0) {
      return res.status(400).json({
        success: false,
        message: "Không thể xóa chuyên ngành đang có lớp sinh hoạt hoặc môn học trực thuộc!",
      });
    }
    await existing.destroy();
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "DELETE_MAJOR",
      targetType: "major",
      targetId: existing.id,
      detail: `Xóa chuyên ngành ${existing.code} - ${existing.name}`,
    });
    res.json({ success: true });
  })
);

// ================= SEMESTERS =================
router.get(
  "/semesters",
  authenticate,
  asyncHandler(async (_req, res) => {
    const semesters = await Semester.findAll({ order: [["startDate", "ASC"]] });
    res.json(semesters);
  })
);

router.post(
  "/semesters",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const code = (req.body.code || "").trim().toUpperCase();
    const name = (req.body.name || "").trim();
    const { startDate, endDate, isCurrent = false } = req.body || {};
    if (!code || !name || !startDate || !endDate) {
      return res.status(400).json({ success: false, message: "Vui lòng nhập đầy đủ thông tin học kỳ." });
    }
    if (isCurrent) {
      await Semester.update({ isCurrent: false }, { where: {} });
    }
    const created = await Semester.create({
      id: makeId("sem"),
      code,
      name,
      startDate,
      endDate,
      isCurrent: Boolean(isCurrent),
    });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "CREATE_SEMESTER",
      targetType: "semester",
      targetId: created.id,
      detail: `Tạo học kỳ mới ${code}`,
    });
    res.status(201).json({ success: true, semester: created });
  })
);

router.put(
  "/semesters/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await Semester.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy học kỳ." });
    await existing.update({
      code: (req.body.code ?? existing.code).trim().toUpperCase(),
      name: (req.body.name ?? existing.name).trim(),
      startDate: req.body.startDate ?? existing.startDate,
      endDate: req.body.endDate ?? existing.endDate,
    });
    res.json({ success: true });
  })
);

router.patch(
  "/semesters/:id/set-current",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await Semester.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy học kỳ." });
    await Semester.update({ isCurrent: false }, { where: {} });
    await existing.update({ isCurrent: true });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "SET_CURRENT_SEMESTER",
      targetType: "semester",
      targetId: existing.id,
      detail: `Đặt học kỳ hiện tại thành ${existing.code}`,
    });
    res.json({ success: true });
  })
);

router.delete(
  "/semesters/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await Semester.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy học kỳ." });
    if (existing.isCurrent) {
      return res.status(400).json({ success: false, message: "Không thể xóa học kỳ hiện tại!" });
    }
    const [g, tt, ex, tui] = await Promise.all([
      Grade.count({ where: { semesterId: existing.id } }),
      Timetable.count({ where: { semesterId: existing.id } }),
      Exam.count({ where: { semesterId: existing.id } }),
      Tuition.count({ where: { semesterId: existing.id } }),
    ]);
    if (g + tt + ex + tui > 0) {
      return res.status(400).json({
        success: false,
        message: "Không thể xóa học kỳ đã có dữ liệu điểm, TKB, lịch thi hoặc học phí!",
      });
    }
    await existing.destroy();
    res.json({ success: true });
  })
);

// ================= SUBJECTS =================
router.get(
  "/subjects",
  authenticate,
  asyncHandler(async (_req, res) => {
    const subjects = await Subject.findAll({ include: [{ model: Major, as: "major" }] });
    res.json(
      subjects.map((s) => ({
        ...s.toJSON(),
        majorName: s.major?.name || "",
      }))
    );
  })
);

router.post(
  "/subjects",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const subjectCode = (req.body.subjectCode || "").trim().toUpperCase();
    const name = (req.body.name || "").trim();
    const credits = Math.max(1, Number(req.body.credits) || 3);
    const majorId = req.body.majorId || (await Major.findOne())?.id;
    if (!subjectCode || !name) {
      return res.status(400).json({ success: false, message: "Mã môn học và tên không được để trống!" });
    }
    const created = await Subject.create({ id: makeId("sub"), subjectCode, name, credits, majorId });
    res.status(201).json({ success: true, subject: created });
  })
);

router.put(
  "/subjects/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await Subject.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy môn học." });
    await existing.update({
      subjectCode: (req.body.subjectCode ?? existing.subjectCode).trim().toUpperCase(),
      name: (req.body.name ?? existing.name).trim(),
      credits: req.body.credits !== undefined ? Math.max(1, Number(req.body.credits) || 1) : existing.credits,
      majorId: req.body.majorId ?? existing.majorId,
    });
    res.json({ success: true });
  })
);

router.delete(
  "/subjects/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await Subject.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy môn học." });
    const [g, tt, ex] = await Promise.all([
      Grade.count({ where: { subjectId: existing.id } }),
      Timetable.count({ where: { subjectId: existing.id } }),
      Exam.count({ where: { subjectId: existing.id } }),
    ]);
    if (g + tt + ex > 0) {
      return res.status(400).json({
        success: false,
        message: "Không thể xóa môn học đang có điểm, lịch học hoặc lịch thi liên kết!",
      });
    }
    await existing.destroy();
    res.json({ success: true });
  })
);

// ================= LECTURERS =================
const hydrateLecturer = async (lec) => {
  const [advised, thesisCount, internshipCount, researchCount, teachingCount, account] =
    await Promise.all([
      ClassRoom.findAll({ where: { advisorId: lec.id }, attributes: ["className"] }),
      Thesis.count({ where: { mentorId: lec.id } }),
      Internship.count({ where: { supervisorId: lec.id } }),
      ScientificResearch.count({ where: { mentorId: lec.id } }),
      Timetable.count({ where: { lecturerId: lec.id } }),
      User.findOne({ where: { lecturerId: lec.id } }),
    ]);

  return {
    ...lec.toJSON(),
    displayName: formatLecturer(lec),
    advisedClasses: advised.map((c) => c.className),
    thesisCount,
    internshipCount,
    researchCount,
    teachingCount,
    accountUsername: account?.username || null,
    accountRole: account?.role || null,
    accountActive: account ? account.isActive : null,
  };
};

router.get(
  "/lecturers",
  authenticate,
  asyncHandler(async (_req, res) => {
    const lecturers = await Lecturer.findAll();
    const data = await Promise.all(lecturers.map(hydrateLecturer));
    res.json(data);
  })
);

router.post(
  "/lecturers",
  authenticate,
  requirePermission("lecturer.create"),
  asyncHandler(async (req, res) => {
    const code = (req.body.lecturerCode || "").trim().toUpperCase();
    if (!code || !req.body.fullName?.trim()) {
      return res.status(400).json({ success: false, message: "Mã giảng viên và họ tên là bắt buộc!" });
    }

    const defaultUsername = code.toLowerCase();
    const hashedPassword = await bcrypt.hash(req.body.defaultPassword || "123", 10);
    let created;

    await sequelize.transaction(async (t) => {
      created = await Lecturer.create(
        {
          id: makeId("lec"),
          lecturerCode: code,
          fullName: req.body.fullName.trim(),
          degree: req.body.degree || "ThS.",
          title: req.body.title || "Giảng viên",
          email: req.body.email?.trim() || "",
          phone: req.body.phone?.trim() || "",
          avatar:
            req.body.avatar ||
            "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
        },
        { transaction: t }
      );

      // Tự động cấp tài khoản đăng nhập cho Giảng viên mới trong bảng tổng hợp users
      await User.create(
        {
          id: makeId("usr"),
          username: defaultUsername,
          password: hashedPassword,
          role: "lecturer",
          lecturerId: created.id,
          studentId: null,
          displayName: null,
          avatar: null,
          isActive: true,
        },
        { transaction: t }
      );
    });

    await appendAuditLog({
      actorUserId: req.user.id,
      action: "CREATE_LECTURER",
      targetType: "lecturer",
      targetId: created.id,
      detail: `Thêm giảng viên ${formatLecturer(created)} (${created.lecturerCode}) & tự động cấp tài khoản "${defaultUsername}"`,
    });
    res.status(201).json({ success: true, lecturer: await hydrateLecturer(created) });
  })
);

// POST /api/lecturers/:id/reset-password — Chức năng Reset mật khẩu Giảng viên (phân quyền riêng: lecturer.reset_password)
router.post(
  "/lecturers/:id/reset-password",
  authenticate,
  requirePermission("lecturer.reset_password"),
  asyncHandler(async (req, res) => {
    const lecturer = await Lecturer.findByPk(req.params.id);
    if (!lecturer) {
      return res.status(404).json({ success: false, message: "Không tìm thấy hồ sơ giảng viên." });
    }

    const newPassword = req.body?.newPassword || "123";
    if (newPassword.length < 3) {
      return res.status(400).json({ success: false, message: "Mật khẩu mới phải có ít nhất 3 ký tự!" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    let account = await User.findOne({ where: { lecturerId: lecturer.id } });

    if (account) {
      if (account.role === "super_admin" && req.user.role !== "super_admin") {
        return res.status(403).json({
          success: false,
          message: "Không có quyền đặt lại mật khẩu tài khoản Super Admin!",
        });
      }
      await account.update({ password: hashedPassword });
    } else {
      account = await User.create({
        id: makeId("usr"),
        username: lecturer.lecturerCode.toLowerCase(),
        password: hashedPassword,
        role: "lecturer",
        lecturerId: lecturer.id,
        studentId: null,
        displayName: null,
        avatar: null,
        isActive: true,
      });
    }

    await appendAuditLog({
      actorUserId: req.user.id,
      action: "RESET_LECTURER_PASSWORD",
      targetType: "lecturer",
      targetId: lecturer.id,
      detail: `Reset mật khẩu giảng viên ${formatLecturer(lecturer)} (@${account.username}) về "${newPassword}"`,
    });

    res.json({
      success: true,
      username: account.username,
      message: `Đã reset mật khẩu giảng viên ${formatLecturer(lecturer)} (@${account.username}) về "${newPassword}".`,
    });
  })
);

router.put(
  "/lecturers/:id",
  authenticate,
  requirePermission("lecturer.edit"),
  asyncHandler(async (req, res) => {
    const existing = await Lecturer.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy giảng viên." });
    await existing.update({
      fullName: req.body.fullName?.trim() ?? existing.fullName,
      degree: req.body.degree ?? existing.degree,
      title: req.body.title ?? existing.title,
      email: req.body.email?.trim() ?? existing.email,
      phone: req.body.phone?.trim() ?? existing.phone,
    });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "UPDATE_LECTURER",
      targetType: "lecturer",
      targetId: existing.id,
      detail: `Cập nhật hồ sơ giảng viên ${formatLecturer(existing)} (${existing.lecturerCode})`,
    });
    res.json({ success: true, lecturer: await hydrateLecturer(existing) });
  })
);

router.delete(
  "/lecturers/:id",
  authenticate,
  requirePermission("lecturer.delete"),
  asyncHandler(async (req, res) => {
    const existing = await Lecturer.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy giảng viên." });
    await existing.destroy();
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "DELETE_LECTURER",
      targetType: "lecturer",
      targetId: existing.id,
      detail: `Xóa hồ sơ giảng viên ${formatLecturer(existing)} (${existing.lecturerCode})`,
    });
    res.json({ success: true });
  })
);

// ================= CLASSES =================
router.get(
  "/classes",
  authenticate,
  asyncHandler(async (_req, res) => {
    const classes = await ClassRoom.findAll({
      include: [
        { model: Major, as: "major" },
        { model: Lecturer, as: "advisor" },
        { model: Student, as: "students", attributes: ["id"] },
      ],
    });
    res.json(
      classes.map((cls) => ({
        id: cls.id,
        className: cls.className,
        courseYear: cls.courseYear,
        majorId: cls.majorId,
        advisorId: cls.advisorId,
        major: cls.major?.name || "Chưa rõ",
        majorCode: cls.major?.code || "",
        advisor: formatLecturer(cls.advisor),
        advisorEmail: cls.advisor?.email || "",
        advisorPhone: cls.advisor?.phone || "",
        totalStudents: cls.students?.length || 0,
      }))
    );
  })
);

router.post(
  "/classes",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const className = (req.body.className || "").trim().toUpperCase();
    if (!className) return res.status(400).json({ success: false, message: "Tên lớp không được để trống!" });
    const created = await ClassRoom.create({
      id: makeId("cls"),
      className,
      courseYear: (req.body.courseYear || "K23 (2025 - 2029)").trim(),
      majorId: req.body.majorId || (await Major.findOne())?.id,
      advisorId: req.body.advisorId || null,
    });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "CREATE_CLASS",
      targetType: "class",
      targetId: created.id,
      detail: `Tạo lớp sinh hoạt mới ${created.className}`,
    });
    res.status(201).json({ success: true, cls: created });
  })
);

router.put(
  "/classes/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await ClassRoom.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy lớp." });
    const className = (req.body.className ?? existing.className).trim().toUpperCase();
    await existing.update({
      className,
      courseYear: (req.body.courseYear ?? existing.courseYear).trim(),
      majorId: req.body.majorId ?? existing.majorId,
      advisorId: req.body.advisorId !== undefined ? req.body.advisorId : existing.advisorId,
    });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "UPDATE_CLASS",
      targetType: "class",
      targetId: existing.id,
      detail: `Cập nhật lớp sinh hoạt ${className}`,
    });
    res.json({ success: true });
  })
);

router.patch(
  "/classes/:id/advisor",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await ClassRoom.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy lớp." });
    const advisorId = req.body.advisorId || null;
    await existing.update({ advisorId });
    const lec = advisorId ? await Lecturer.findByPk(advisorId) : null;
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "ASSIGN_ADVISOR",
      targetType: "class",
      targetId: existing.id,
      detail: `Phân công CVHT lớp ${existing.className}: ${formatLecturer(lec)}`,
    });
    res.json({ success: true });
  })
);

router.delete(
  "/classes/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await ClassRoom.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy lớp." });
    const stuCount = await Student.count({ where: { classId: existing.id } });
    if (stuCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Lớp ${existing.className} đang có ${stuCount} sinh viên theo học. Hãy chuyển lớp trước khi xóa!`,
      });
    }
    await existing.destroy();
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "DELETE_CLASS",
      targetType: "class",
      targetId: existing.id,
      detail: `Xóa lớp sinh hoạt ${existing.className}`,
    });
    res.json({ success: true });
  })
);

export default router;
