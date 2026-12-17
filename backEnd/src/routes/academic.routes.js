import { Router } from "express";
import bcrypt from "bcryptjs";
import {
  sequelize,
  Student,
  ClassRoom,
  Major,
  Lecturer,
  Grade,
  Subject,
  Semester,
  GraduationStandard,
  Tuition,
  Timetable,
  Attendance,
  Exam,
  User,
} from "../models/index.js";
import { authenticate } from "../middlewares/auth.js";
import { requirePermission, hasRolePermission } from "../middlewares/rbac.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { saveStudentAvatarFromBase64 } from "../utils/branding.js";
import {
  makeId,
  formatLecturer,
  getCurrentSemester,
  fetchJoinedStudentById,
  formatJoinedStudent,
  resolveUserDisplay,
  appendAuditLog,
} from "../utils/helpers.js";

const router = Router();

// ================= STUDENTS =================
router.get(
  "/students",
  authenticate,
  asyncHandler(async (req, res) => {
    const { classId, advisorId } = req.query;
    const where = {};
    if (classId) {
      where.classId = classId;
    } else if (advisorId) {
      const advised = await ClassRoom.findAll({
        where: { advisorId },
        attributes: ["id"],
      });
      where.classId = advised.map((c) => c.id);
    }

    const students = await Student.findAll({
      where,
      include: [
        {
          model: ClassRoom,
          as: "classRoom",
          include: [
            { model: Major, as: "major" },
            { model: Lecturer, as: "advisor" },
          ],
        },
        {
          model: Grade,
          as: "grades",
          include: [
            { model: Subject, as: "subject" },
            { model: Semester, as: "semester" },
          ],
        },
        { model: GraduationStandard, as: "graduationStandards" },
      ],
    });

    const data = await Promise.all(students.map(formatJoinedStudent));
    res.json(data);
  })
);

router.get(
  "/students/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const student = await fetchJoinedStudentById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: "Không tìm thấy sinh viên." });
    }
    res.json(student);
  })
);

router.post(
  "/students",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const studentCode = (body.studentCode || "").trim().toUpperCase();
    const fullName = (body.fullName || "").trim();
    if (!studentCode || !fullName) {
      return res
        .status(400)
        .json({ success: false, message: "Mã sinh viên và họ tên không được để trống!" });
    }

    const id = makeId("stu");
    const firstClass = body.classId ? null : await ClassRoom.findOne();
    const currentSem = await getCurrentSemester();
    // Mật khẩu mặc định khi tạo tài khoản sinh viên mới là MSSV của sinh viên đó
    const defaultStudentPassword = (body.defaultPassword || "").trim() || studentCode;
    const hashedPassword = await bcrypt.hash(defaultStudentPassword, 10);

    let uploadedAvatarUrl =
      body.avatar ||
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150";
    if (body.avatarBase64) {
      const canUploadAvatar = await hasRolePermission(req.user.role, "student.upload_avatar");
      if (!canUploadAvatar) {
        return res.status(403).json({
          success: false,
          message: "Bạn chưa được cấp quyền upload ảnh sinh viên (student.upload_avatar).",
        });
      }
      uploadedAvatarUrl = saveStudentAvatarFromBase64(
        studentCode,
        body.avatarBase64,
        body.avatarMimeType || "image/jpeg"
      );
    }

    await sequelize.transaction(async (t) => {
      await Student.create(
        {
          id,
          studentCode,
          fullName,
          gender: body.gender || "Nam",
          dob: body.dob || "2004-01-01",
          email: body.email?.trim() || "",
          phone: body.phone?.trim() || "",
          address: body.address?.trim() || "",
          classId: body.classId || firstClass?.id,
          status: body.status || "active",
          avatar: uploadedAvatarUrl,
        },
        { transaction: t }
      );

      // Tự động cấp tài khoản đăng nhập cho Sinh viên mới trong bảng tổng hợp users
      await User.create(
        {
          id: makeId("usr"),
          username: studentCode,
          password: hashedPassword,
          role: "student",
          lecturerId: null,
          studentId: id,
          displayName: null,
          avatar: null,
          isActive: true,
        },
        { transaction: t }
      );

      const defaultStandards = [
        { category: "english", title: "Ngoại ngữ (Tiếng Anh)", detail: "Chưa nộp chứng chỉ", status: "pending" },
        { category: "it", title: "Tin học Quốc tế", detail: "Chưa nộp chứng chỉ", status: "pending" },
        { category: "defense", title: "Giáo dục Quốc phòng - An ninh", detail: "Chưa hoàn thành", status: "pending" },
        { category: "pe", title: "Giáo dục Thể chất", detail: "Chưa hoàn thành", status: "pending" },
      ];
      await GraduationStandard.bulkCreate(
        defaultStandards.map((st, idx) => ({ id: `${id}_gs_${idx}`, studentId: id, ...st })),
        { transaction: t }
      );

      if (currentSem) {
        await Tuition.create(
          {
            id: makeId("tui"),
            studentId: id,
            semesterId: currentSem.id,
            totalFee: 11500000,
            paidAmount: 0,
            status: "unpaid",
            lastRemindedAt: null,
          },
          { transaction: t }
        );
      }
    });

    await appendAuditLog({
      actorUserId: req.user.id,
      action: "CREATE_STUDENT",
      targetType: "student",
      targetId: id,
      detail: `Thêm sinh viên ${fullName} (${studentCode}) & tự động cấp tài khoản "${studentCode}"`,
    });

    const created = await fetchJoinedStudentById(id);
    res.status(201).json(created);
  })
);

// POST /api/students/:id/reset-password — Chức năng Reset mật khẩu Sinh viên (phân quyền riêng: student.reset_password)
router.post(
  "/students/:id/reset-password",
  authenticate,
  requirePermission("student.reset_password"),
  asyncHandler(async (req, res) => {
    const student = await Student.findByPk(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: "Không tìm thấy hồ sơ sinh viên." });
    }

    // Mặc định reset mật khẩu sinh viên về MSSV của chính sinh viên đó
    const newPassword = (req.body?.newPassword || "").trim() || student.studentCode;
    if (newPassword.length < 3) {
      return res.status(400).json({ success: false, message: "Mật khẩu mới phải có ít nhất 3 ký tự!" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    let account = await User.findOne({ where: { studentId: student.id } });

    if (account) {
      await account.update({ password: hashedPassword });
    } else {
      account = await User.create({
        id: makeId("usr"),
        username: student.studentCode,
        password: hashedPassword,
        role: "student",
        lecturerId: null,
        studentId: student.id,
        displayName: null,
        avatar: null,
        isActive: true,
      });
    }

    await appendAuditLog({
      actorUserId: req.user.id,
      action: "RESET_STUDENT_PASSWORD",
      targetType: "student",
      targetId: student.id,
      detail: `Reset mật khẩu sinh viên ${student.fullName} (@${account.username}) về MSSV "${newPassword}"`,
    });

    res.json({
      success: true,
      username: account.username,
      defaultPassword: newPassword,
      message: `Đã reset mật khẩu sinh viên ${student.fullName} (@${account.username}) về MSSV "${newPassword}".`,
    });
  })
);

// POST /api/students/:id/avatar — Upload / cập nhật ảnh sinh viên (phân quyền: student.upload_avatar)
router.post(
  "/students/:id/avatar",
  authenticate,
  requirePermission("student.upload_avatar"),
  asyncHandler(async (req, res) => {
    const student = await Student.findByPk(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: "Không tìm thấy hồ sơ sinh viên." });
    }

    // Nếu là sinh viên đang đăng nhập -> chỉ cho phép tự upload ảnh của chính mình
    if (req.user.role === "student" && req.user.studentId !== student.id) {
      return res.status(403).json({
        success: false,
        message: "Sinh viên chỉ được phép tự tải lên ảnh đại diện của chính mình!",
      });
    }

    const { imageBase64, mimeType } = req.body || {};
    try {
      const nextAvatar = saveStudentAvatarFromBase64(
        student.studentCode,
        imageBase64,
        mimeType || "image/jpeg",
        student.avatar
      );
      await student.update({ avatar: nextAvatar });

      await appendAuditLog({
        actorUserId: req.user.id,
        action: "UPLOAD_STUDENT_AVATAR",
        targetType: "student",
        targetId: student.id,
        detail: `Cập nhật ảnh sinh viên ${student.fullName} (${student.studentCode})`,
      });

      const updated = await fetchJoinedStudentById(student.id);
      res.json({
        success: true,
        avatar: nextAvatar,
        student: updated,
        message: "Đã cập nhật ảnh sinh viên thành công!",
      });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  })
);

router.put(
  "/students/:id",
  authenticate,
  requirePermission("student.edit"),
  asyncHandler(async (req, res) => {
    const existing = await Student.findByPk(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Không tìm thấy sinh viên." });
    }
    const b = req.body || {};
    let nextAvatar = existing.avatar;
    if (b.avatarBase64) {
      const canUploadAvatar = await hasRolePermission(req.user.role, "student.upload_avatar");
      if (!canUploadAvatar) {
        return res.status(403).json({
          success: false,
          message: "Bạn chưa được cấp quyền upload ảnh sinh viên (student.upload_avatar).",
        });
      }
      nextAvatar = saveStudentAvatarFromBase64(
        existing.studentCode,
        b.avatarBase64,
        b.avatarMimeType || "image/jpeg",
        existing.avatar
      );
    }
    await existing.update({
      fullName: b.fullName ?? existing.fullName,
      gender: b.gender ?? existing.gender,
      dob: b.dob ?? existing.dob,
      email: b.email ?? existing.email,
      phone: b.phone ?? existing.phone,
      address: b.address ?? existing.address,
      classId: b.classId ?? existing.classId,
      status: b.status ?? existing.status,
      avatar: nextAvatar,
    });
    res.json(await fetchJoinedStudentById(existing.id));
  })
);

router.delete(
  "/students/:id",
  authenticate,
  requirePermission("student.delete"),
  asyncHandler(async (req, res) => {
    const existing = await Student.findByPk(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Không tìm thấy sinh viên." });
    }
    await existing.destroy(); // ON DELETE CASCADE tự dọn bảng con trong MySQL
    res.json({ success: true });
  })
);

// ================= GRADES & GRADUATION STANDARDS =================
router.post(
  "/students/:id/grades",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const studentId = req.params.id;
    const { subjectId, semesterId, score } = req.body || {};
    const numericScore = Math.max(0, Math.min(10, Number(score)));
    const semId = semesterId || (await getCurrentSemester())?.id;

    const existing = await Grade.findOne({
      where: { studentId, subjectId, semesterId: semId },
    });
    if (existing) {
      await existing.update({ score: numericScore });
    } else {
      await Grade.create({
        id: makeId("grd"),
        studentId,
        subjectId,
        semesterId: semId,
        score: numericScore,
      });
    }
    res.json(await fetchJoinedStudentById(studentId));
  })
);

router.delete(
  "/grades/:gradeId",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await Grade.findByPk(req.params.gradeId);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy điểm." });
    const stuId = existing.studentId;
    await existing.destroy();
    res.json(await fetchJoinedStudentById(stuId));
  })
);

router.put(
  "/graduation-standards/:standardId",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await GraduationStandard.findByPk(req.params.standardId);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Không tìm thấy tiêu chí chuẩn đầu ra." });
    }
    await existing.update({
      status: req.body.status || existing.status,
      detail: req.body.detail !== undefined ? req.body.detail.trim() : existing.detail,
    });
    res.json(await fetchJoinedStudentById(existing.studentId));
  })
);

router.patch(
  "/graduation-standards/:standardId/toggle",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await GraduationStandard.findByPk(req.params.standardId);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Không tìm thấy tiêu chí chuẩn đầu ra." });
    }
    const nextStatus = existing.status === "passed" ? "pending" : "passed";
    await existing.update({
      status: nextStatus,
      detail:
        req.body?.detail ??
        (nextStatus === "passed"
          ? "Đã hoàn thành đạt chuẩn đầu ra"
          : "Chưa hoàn thành chuẩn đầu ra"),
    });
    res.json(await fetchJoinedStudentById(existing.studentId));
  })
);

// ================= TIMETABLES =================
router.get(
  "/timetables",
  authenticate,
  asyncHandler(async (req, res) => {
    const { studentId, lecturerId, classId, dayOfWeek, semesterId, date } = req.query;
    const where = {};
    if (classId) {
      where.classId = classId;
    } else if (studentId) {
      const stu = await Student.findByPk(studentId);
      if (stu) where.classId = stu.classId;
    }
    if (lecturerId) where.lecturerId = lecturerId;
    if (semesterId) where.semesterId = semesterId;
    if (dayOfWeek) where.dayOfWeek = Number(dayOfWeek);

    let list = await Timetable.findAll({
      where,
      include: [
        { model: Subject, as: "subject" },
        { model: Lecturer, as: "lecturer" },
        { model: ClassRoom, as: "classRoom" },
        { model: Semester, as: "semester" },
      ],
      order: [
        ["dayOfWeek", "ASC"],
        ["startTime", "ASC"],
      ],
    });

    if (date) {
      list = list.filter(
        (item) => (!item.startDate || date >= item.startDate) && (!item.endDate || date <= item.endDate)
      );
    }

    res.json(
      list.map((item) => ({
        ...item.toJSON(),
        time: `${item.startTime} - ${item.endTime}`,
        subjectCode: item.subject?.subjectCode || "",
        subjectName: item.subject?.name || "Học phần",
        lecturer: formatLecturer(item.lecturer),
        classGroup: item.classRoom?.className || "",
        semesterCode: item.semester?.code || "",
      }))
    );
  })
);

router.post(
  "/timetables",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const sem =
      (b.semesterId ? await Semester.findByPk(b.semesterId) : null) ||
      (await getCurrentSemester());
    const startTime = b.startTime || "07:30";
    const hour = Number(startTime.split(":")[0]);
    const created = await Timetable.create({
      id: makeId("tt"),
      classId: b.classId,
      subjectId: b.subjectId,
      lecturerId: b.lecturerId || null,
      semesterId: sem?.id,
      dayOfWeek: Number(b.dayOfWeek) || 2,
      startTime,
      endTime: b.endTime || "11:00",
      session: hour < 12 ? "morning" : "afternoon",
      room: (b.room || "A1-101").trim(),
      type: b.type || "offline",
      startDate: b.startDate || sem?.startDate || "2026-09-01",
      endDate: b.endDate || sem?.endDate || "2026-12-31",
    });
    res.status(201).json({ success: true, slot: created });
  })
);

router.put(
  "/timetables/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await Timetable.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy buổi học." });
    const b = req.body || {};
    const sem =
      (b.semesterId ? await Semester.findByPk(b.semesterId) : null) ||
      (await Semester.findByPk(existing.semesterId));
    const st = b.startTime || existing.startTime;
    const hour = Number(st.split(":")[0]);
    await existing.update({
      classId: b.classId ?? existing.classId,
      subjectId: b.subjectId ?? existing.subjectId,
      lecturerId: b.lecturerId !== undefined ? b.lecturerId : existing.lecturerId,
      semesterId: sem?.id || existing.semesterId,
      dayOfWeek: b.dayOfWeek !== undefined ? Number(b.dayOfWeek) : existing.dayOfWeek,
      startTime: st,
      endTime: b.endTime || existing.endTime,
      session: hour < 12 ? "morning" : "afternoon",
      room: b.room !== undefined ? b.room.trim() : existing.room,
      type: b.type || existing.type,
      startDate: sem?.startDate || existing.startDate,
      endDate: sem?.endDate || existing.endDate,
    });
    res.json({ success: true });
  })
);

router.delete(
  "/timetables/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await Timetable.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy buổi học." });
    await existing.destroy();
    res.json({ success: true });
  })
);

// ================= EXAMS =================
router.get(
  "/exams",
  authenticate,
  asyncHandler(async (req, res) => {
    const { studentId, classId, semesterId, examType } = req.query;
    const where = {};
    if (classId) {
      where.classId = classId;
    } else if (studentId) {
      const stu = await Student.findByPk(studentId);
      if (stu) where.classId = stu.classId;
    }
    if (semesterId) where.semesterId = semesterId;
    if (examType && examType !== "all") where.examType = examType;

    const list = await Exam.findAll({
      where,
      include: [
        { model: Subject, as: "subject" },
        { model: ClassRoom, as: "classRoom" },
        { model: Semester, as: "semester" },
      ],
      order: [["examDate", "ASC"]],
    });

    res.json(
      list.map((e) => ({
        ...e.toJSON(),
        subjectCode: e.subject?.subjectCode || "",
        subjectName: e.subject?.name || "Học phần",
        credits: e.subject?.credits || 0,
        className: e.classRoom?.className || "",
        semesterCode: e.semester?.code || "",
      }))
    );
  })
);

router.post(
  "/exams",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const sem =
      (b.semesterId ? await Semester.findByPk(b.semesterId) : null) ||
      (await getCurrentSemester());
    const created = await Exam.create({
      id: makeId("ex"),
      subjectId: b.subjectId,
      semesterId: sem?.id,
      classId: b.classId,
      examDate: b.examDate || "2026-12-28",
      startTime: b.startTime || "07:30",
      endTime: b.endTime || "09:00",
      room: (b.room || "A2-201").trim(),
      examType: b.examType || "final",
      format: (b.format || "Tự luận").trim(),
    });
    res.status(201).json({ success: true, exam: created });
  })
);

router.put(
  "/exams/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await Exam.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy lịch thi." });
    const b = req.body || {};
    await existing.update({
      subjectId: b.subjectId ?? existing.subjectId,
      semesterId: b.semesterId ?? existing.semesterId,
      classId: b.classId ?? existing.classId,
      examDate: b.examDate ?? existing.examDate,
      startTime: b.startTime ?? existing.startTime,
      endTime: b.endTime ?? existing.endTime,
      room: b.room !== undefined ? b.room.trim() : existing.room,
      examType: b.examType ?? existing.examType,
      format: b.format !== undefined ? b.format.trim() : existing.format,
    });
    res.json({ success: true });
  })
);

router.delete(
  "/exams/:id",
  authenticate,
  requirePermission("student.create"),
  asyncHandler(async (req, res) => {
    const existing = await Exam.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy lịch thi." });
    await existing.destroy();
    res.json({ success: true });
  })
);

// ================= ATTENDANCES =================
router.get(
  "/attendances/session",
  authenticate,
  asyncHandler(async (req, res) => {
    const { timetableId, sessionDate } = req.query;
    const slot = await Timetable.findByPk(timetableId);
    if (!slot) return res.json([]);

    const [classStudents, existingRows] = await Promise.all([
      Student.findAll({ where: { classId: slot.classId } }),
      Attendance.findAll({ where: { timetableId, sessionDate } }),
    ]);

    const map = new Map(existingRows.map((a) => [a.studentId, a]));
    res.json(
      classStudents.map((stu) => {
        const rec = map.get(stu.id);
        return {
          studentId: stu.id,
          studentCode: stu.studentCode,
          fullName: stu.fullName,
          avatar: stu.avatar,
          status: rec?.status || "present",
          note: rec?.note || "",
          hasSavedRecord: Boolean(rec),
        };
      })
    );
  })
);

router.post(
  "/attendances/batch",
  authenticate,
  requirePermission("attendance.manage"),
  asyncHandler(async (req, res) => {
    const { timetableId, sessionDate, records = [] } = req.body || {};
    const lecturerId = req.user.lecturerId || null;
    const recordedByUserId = req.user.id;

    await sequelize.transaction(async (t) => {
      for (const rec of records) {
        const existing = await Attendance.findOne({
          where: { timetableId, studentId: rec.studentId, sessionDate },
          transaction: t,
        });
        if (existing) {
          await existing.update(
            { status: rec.status, note: rec.note || "", recordedBy: lecturerId, recordedByUserId },
            { transaction: t }
          );
        } else {
          await Attendance.create(
            {
              id: makeId("att"),
              timetableId,
              studentId: rec.studentId,
              sessionDate,
              status: rec.status,
              note: rec.note || "",
              recordedBy: lecturerId,
              recordedByUserId,
            },
            { transaction: t }
          );
        }
      }
    });
    res.json({ success: true });
  })
);

router.get(
  "/attendances/student/:studentId",
  authenticate,
  asyncHandler(async (req, res) => {
    const rows = await Attendance.findAll({
      where: { studentId: req.params.studentId },
      include: [
        {
          model: Timetable,
          as: "timetable",
          include: [
            { model: Subject, as: "subject" },
            { model: Lecturer, as: "lecturer" },
          ],
        },
        { model: Lecturer, as: "recorderLecturer" },
        {
          model: User,
          as: "recorderUser",
          include: [{ model: Lecturer, as: "lecturer" }],
        },
      ],
      order: [["sessionDate", "DESC"]],
    });

    const myRecords = await Promise.all(
      rows.map(async (a) => {
        const recordedByName = a.recorderLecturer
          ? formatLecturer(a.recorderLecturer)
          : a.recorderUser
          ? (await resolveUserDisplay(a.recorderUser)).name
          : formatLecturer(a.timetable?.lecturer);

        return {
          ...a.toJSON(),
          subjectCode: a.timetable?.subject?.subjectCode || "",
          subjectName: a.timetable?.subject?.name || "Học phần",
          room: a.timetable?.room || "",
          time: a.timetable ? `${a.timetable.startTime} - ${a.timetable.endTime}` : "",
          lecturer: recordedByName,
        };
      })
    );

    const total = myRecords.length;
    const present = myRecords.filter((r) => r.status === "present").length;
    const late = myRecords.filter((r) => r.status === "late").length;
    const absent = myRecords.filter((r) => r.status === "absent").length;
    const attendanceRate = total > 0 ? Math.round(((present + late) / total) * 100) : 100;
    const absentRate = total > 0 ? Math.round((absent / total) * 100) : 0;

    res.json({
      stats: {
        total,
        present,
        late,
        absent,
        attendanceRate,
        absentRate,
        isAtRisk: total > 0 && absentRate > 20,
      },
      records: myRecords,
    });
  })
);

export default router;
