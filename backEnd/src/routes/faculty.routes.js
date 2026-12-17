import { Router } from "express";
import { Op } from "sequelize";
import {
  sequelize,
  Thesis,
  Internship,
  ScientificResearch,
  AcademicWarning,
  StudentRequest,
  Tuition,
  Scholarship,
  Event,
  EventRegistration,
  Notification,
  AlumniSurvey,
  Student,
  ClassRoom,
  Lecturer,
  Semester,
  User,
  Grade,
  Subject,
  Attendance,
} from "../models/index.js";
import { authenticate } from "../middlewares/auth.js";
import { requirePermission } from "../middlewares/rbac.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import {
  makeId,
  todayDate,
  nowTimestamp,
  formatLecturer,
  getCurrentSemester,
  fetchJoinedStudentById,
  formatJoinedStudent,
  resolveUserDisplay,
  appendAuditLog,
  createUserNotification,
  notifyStudentByStudentId,
} from "../utils/helpers.js";

const router = Router();

// ================= THESES =================
router.get(
  "/theses",
  authenticate,
  asyncHandler(async (req, res) => {
    const { mentorId, studentId } = req.query;
    const where = {};
    if (mentorId) where.mentorId = mentorId;
    if (studentId) where.studentId = studentId;
    const rows = await Thesis.findAll({
      where,
      include: [
        { model: Student, as: "student" },
        { model: Lecturer, as: "mentor" },
      ],
    });
    res.json(
      rows.map((t) => ({
        ...t.toJSON(),
        studentName: t.student?.fullName || "Không rõ",
        studentCode: t.student?.studentCode || "",
        mentor: formatLecturer(t.mentor),
      }))
    );
  })
);

router.post(
  "/theses",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const sem = (b.semesterId ? await Semester.findByPk(b.semesterId) : null) || (await getCurrentSemester());
    const created = await Thesis.create({
      id: makeId("tp"),
      studentId: b.studentId,
      mentorId: b.mentorId || null,
      semesterId: sem?.id,
      title: (b.title || "").trim(),
      status: "in_progress",
      defenseDate: b.defenseDate || "2026-12-28",
      councilRoom: (b.councilRoom || "A3-204").trim(),
      score: null,
    });
    res.status(201).json({ success: true, thesis: created });
  })
);

router.put(
  "/theses/:id",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await Thesis.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy đề tài." });
    const b = req.body || {};
    await existing.update({
      studentId: b.studentId ?? existing.studentId,
      mentorId: b.mentorId !== undefined ? b.mentorId : existing.mentorId,
      title: b.title !== undefined ? b.title.trim() : existing.title,
      defenseDate: b.defenseDate ?? existing.defenseDate,
      councilRoom: b.councilRoom !== undefined ? b.councilRoom.trim() : existing.councilRoom,
      status: b.status ?? existing.status,
    });
    res.json({ success: true });
  })
);

router.patch(
  "/theses/:id/grade",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await Thesis.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy đề tài." });
    const score = Math.max(0, Math.min(10, Number(req.body.score)));
    await existing.update({ score, status: "defended" });
    res.json({ success: true });
  })
);

router.delete(
  "/theses/:id",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await Thesis.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy đề tài." });
    await existing.destroy();
    res.json({ success: true });
  })
);

// ================= INTERNSHIPS =================
router.get(
  "/internships",
  authenticate,
  asyncHandler(async (req, res) => {
    const { supervisorId, studentId } = req.query;
    const where = {};
    if (supervisorId) where.supervisorId = supervisorId;
    if (studentId) where.studentId = studentId;
    const rows = await Internship.findAll({
      where,
      include: [
        { model: Student, as: "student" },
        { model: Lecturer, as: "supervisor" },
      ],
    });
    res.json(
      rows.map((i) => ({
        ...i.toJSON(),
        studentName: i.student?.fullName || "Không rõ",
        studentCode: i.student?.studentCode || "",
        facultySupervisor: formatLecturer(i.supervisor),
      }))
    );
  })
);

router.post(
  "/internships",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const sem = (b.semesterId ? await Semester.findByPk(b.semesterId) : null) || (await getCurrentSemester());
    const created = await Internship.create({
      id: makeId("in"),
      studentId: b.studentId,
      supervisorId: b.supervisorId || null,
      semesterId: sem?.id,
      company: (b.company || "").trim(),
      position: (b.position || "").trim(),
      companyMentor: (b.companyMentor || "Đang cập nhật").trim(),
      status: "ongoing",
      midtermScore: null,
      finalScore: null,
    });
    res.status(201).json({ success: true, internship: created });
  })
);

router.put(
  "/internships/:id",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await Internship.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy hồ sơ OJT." });
    const b = req.body || {};
    await existing.update({
      studentId: b.studentId ?? existing.studentId,
      supervisorId: b.supervisorId !== undefined ? b.supervisorId : existing.supervisorId,
      company: b.company !== undefined ? b.company.trim() : existing.company,
      position: b.position !== undefined ? b.position.trim() : existing.position,
      companyMentor: b.companyMentor !== undefined ? b.companyMentor.trim() : existing.companyMentor,
    });
    res.json({ success: true });
  })
);

router.patch(
  "/internships/:id/scores",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await Internship.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy hồ sơ OJT." });
    const { midtermScore, finalScore } = req.body || {};
    const mid = midtermScore !== "" && midtermScore != null ? Math.max(0, Math.min(10, Number(midtermScore))) : null;
    const fin = finalScore !== "" && finalScore != null ? Math.max(0, Math.min(10, Number(finalScore))) : null;
    await existing.update({
      midtermScore: mid,
      finalScore: fin,
      status: fin !== null ? "completed" : "ongoing",
    });
    res.json({ success: true });
  })
);

router.delete(
  "/internships/:id",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await Internship.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy hồ sơ OJT." });
    await existing.destroy();
    res.json({ success: true });
  })
);

// ================= SCIENTIFIC RESEARCH =================
router.get(
  "/research",
  authenticate,
  asyncHandler(async (req, res) => {
    const { mentorId, studentId } = req.query;
    const where = {};
    if (mentorId) where.mentorId = mentorId;
    if (studentId) where.leadStudentId = studentId;
    const rows = await ScientificResearch.findAll({
      where,
      include: [
        { model: Student, as: "leadStudent" },
        { model: Lecturer, as: "mentor" },
      ],
    });
    res.json(
      rows.map((r) => ({
        ...r.toJSON(),
        leadStudent: r.leadStudent?.fullName || "Không rõ",
        studentCode: r.leadStudent?.studentCode || "",
        mentor: formatLecturer(r.mentor),
      }))
    );
  })
);

router.post(
  "/research",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const created = await ScientificResearch.create({
      id: makeId("sr"),
      leadStudentId: b.leadStudentId,
      mentorId: b.mentorId || null,
      title: (b.title || "").trim(),
      award: (b.award || "Chưa nghiệm thu").trim(),
      status: "reviewing",
    });
    res.status(201).json({ success: true, research: created });
  })
);

router.put(
  "/research/:id",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await ScientificResearch.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy đề tài NCKH." });
    const b = req.body || {};
    await existing.update({
      leadStudentId: b.leadStudentId ?? existing.leadStudentId,
      mentorId: b.mentorId !== undefined ? b.mentorId : existing.mentorId,
      title: b.title !== undefined ? b.title.trim() : existing.title,
      award: b.award !== undefined ? b.award.trim() : existing.award,
      status: b.status ?? existing.status,
    });
    res.json({ success: true });
  })
);

router.patch(
  "/research/:id/status",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await ScientificResearch.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy đề tài NCKH." });
    await existing.update({
      status: req.body.status || existing.status,
      award: req.body.award !== undefined ? req.body.award.trim() : existing.award,
    });
    res.json({ success: true });
  })
);

router.delete(
  "/research/:id",
  authenticate,
  requirePermission("grade.edit"),
  asyncHandler(async (req, res) => {
    const existing = await ScientificResearch.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy đề tài NCKH." });
    await existing.destroy();
    res.json({ success: true });
  })
);

// ================= ACADEMIC WARNINGS =================
router.get(
  "/warnings",
  authenticate,
  asyncHandler(async (req, res) => {
    const { advisorId, semesterId, studentId } = req.query;
    const where = {};
    if (semesterId && semesterId !== "all") where.semesterId = semesterId;
    if (studentId) where.studentId = studentId;

    const rows = await AcademicWarning.findAll({
      where,
      include: [
        { model: Student, as: "student", include: [{ model: ClassRoom, as: "classRoom" }] },
        { model: Semester, as: "semester" },
      ],
    });

    const mapped = rows.map((w) => ({
      ...w.toJSON(),
      fullName: w.student?.fullName || "Không rõ",
      studentCode: w.student?.studentCode || "",
      className: w.student?.classRoom?.className || "",
      semesterCode: w.semester?.code || "",
      advisorId: w.student?.classRoom?.advisorId || null,
    }));

    res.json(advisorId ? mapped.filter((w) => w.advisorId === advisorId) : mapped);
  })
);

router.post(
  "/warnings",
  authenticate,
  requirePermission("warning.notify"),
  asyncHandler(async (req, res) => {
    const { studentId, semesterId, warningLevel = 1, reason } = req.body || {};
    const sem = (semesterId ? await Semester.findByPk(semesterId) : null) || (await getCurrentSemester());
    const stu = await fetchJoinedStudentById(studentId);
    const debtCredits = (stu?.grades || [])
      .filter((g) => Number(g.score) < 5)
      .reduce((sum, g) => sum + (Number(g.credits) || 0), 0);

    const created = await AcademicWarning.create({
      id: makeId("w"),
      studentId,
      semesterId: sem?.id,
      warningLevel: Number(warningLevel) || 1,
      cumulativeGpa: stu?.gpa4 || 0,
      debtCredits,
      reason: (reason || "").trim(),
      notifiedAt: null,
    });
    res.status(201).json({ success: true, warning: created });
  })
);

router.put(
  "/warnings/:id",
  authenticate,
  requirePermission("warning.notify"),
  asyncHandler(async (req, res) => {
    const existing = await AcademicWarning.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy cảnh báo." });
    await existing.update({
      warningLevel: req.body.warningLevel !== undefined ? Number(req.body.warningLevel) : existing.warningLevel,
      reason: req.body.reason !== undefined ? req.body.reason.trim() : existing.reason,
      semesterId: req.body.semesterId || existing.semesterId,
    });
    res.json({ success: true });
  })
);

router.patch(
  "/warnings/:id/notify",
  authenticate,
  requirePermission("warning.notify"),
  asyncHandler(async (req, res) => {
    const existing = await AcademicWarning.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy cảnh báo." });
    const now = todayDate();
    await existing.update({ notifiedAt: now });
    await notifyStudentByStudentId({
      studentId: existing.studentId,
      senderUserId: req.user.id,
      type: "academic_warning",
      title: `Thông báo cảnh báo học vụ mức ${existing.warningLevel}`,
      body: `Lý do: ${existing.reason}. GPA: ${existing.cumulativeGpa}, nợ ${existing.debtCredits} tín chỉ. Vui lòng liên hệ CVHT.`,
    });
    res.json({ success: true, notifiedAt: now });
  })
);

router.post(
  "/warnings/scan-gpa",
  authenticate,
  requirePermission("warning.notify"),
  asyncHandler(async (req, res) => {
    const sem =
      (req.body?.semesterId ? await Semester.findByPk(req.body.semesterId) : null) ||
      (await getCurrentSemester());
    const allStudents = await Student.findAll({
      include: [
        { model: Grade, as: "grades", include: [{ model: Subject, as: "subject" }] },
        { model: ClassRoom, as: "classRoom" },
      ],
    });

    let added = 0;
    for (const s of allStudents) {
      const exists = await AcademicWarning.findOne({
        where: { studentId: s.id, semesterId: sem.id },
      });
      if (exists) continue;
      const joined = await formatJoinedStudent(s);
      if (joined.totalCredits > 0 && joined.gpa4 < 2.0) {
        const debtCredits = joined.grades
          .filter((g) => Number(g.score) < 5)
          .reduce((sum, g) => sum + (Number(g.credits) || 0), 0);
        await AcademicWarning.create({
          id: makeId("w"),
          studentId: s.id,
          semesterId: sem.id,
          warningLevel: joined.gpa4 < 1.5 ? 2 : 1,
          cumulativeGpa: joined.gpa4,
          debtCredits,
          reason: `Rà soát tự động: GPA hệ 4 (${joined.gpa4}) dưới ngưỡng 2.0`,
          notifiedAt: null,
        });
        added += 1;
      }
    }
    res.json({ success: true, added });
  })
);

router.delete(
  "/warnings/:id",
  authenticate,
  requirePermission("warning.notify"),
  asyncHandler(async (req, res) => {
    const existing = await AcademicWarning.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy cảnh báo." });
    await existing.destroy();
    res.json({ success: true });
  })
);

// ================= STUDENT REQUESTS =================
router.get(
  "/requests",
  authenticate,
  asyncHandler(async (req, res) => {
    const { studentId } = req.query;
    const where = {};
    if (studentId) where.studentId = studentId;
    const rows = await StudentRequest.findAll({
      where,
      include: [
        { model: Student, as: "student" },
        { model: Lecturer, as: "reviewer" },
        { model: User, as: "reviewerUser", include: [{ model: Lecturer, as: "lecturer" }] },
      ],
      order: [["submittedDate", "DESC"]],
    });

    const data = await Promise.all(
      rows.map(async (r) => ({
        ...r.toJSON(),
        studentName: r.student?.fullName || "Không rõ",
        studentCode: r.student?.studentCode || "",
        reviewerName: r.reviewer
          ? formatLecturer(r.reviewer)
          : r.reviewerUser
          ? (await resolveUserDisplay(r.reviewerUser)).name
          : null,
      }))
    );
    res.json(data);
  })
);

router.post(
  "/requests",
  authenticate,
  asyncHandler(async (req, res) => {
    const { studentId, type, reason } = req.body || {};
    const created = await StudentRequest.create({
      id: makeId("rq"),
      studentId: studentId || req.user.studentId,
      type,
      reason: (reason || "").trim(),
      submittedDate: todayDate(),
      status: "pending",
      reviewerId: null,
      reviewerUserId: null,
    });
    res.status(201).json(created);
  })
);

router.patch(
  "/requests/:id/review",
  authenticate,
  requirePermission("request.review"),
  asyncHandler(async (req, res) => {
    const target = await StudentRequest.findByPk(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: "Không tìm thấy đơn từ." });
    const { status } = req.body || {};
    await target.update({
      status,
      reviewerId: req.user.lecturerId || null,
      reviewerUserId: req.user.id,
    });
    await notifyStudentByStudentId({
      studentId: target.studentId,
      senderUserId: req.user.id,
      type: "request",
      title: `${target.type}: ${status === "approved" ? "Đã được duyệt" : "Bị từ chối"}`,
      body: `Đơn "${target.type}" nộp ngày ${target.submittedDate} đã được cập nhật trạng thái: ${status === "approved" ? "Chấp thuận" : "Từ chối"}.`,
    });
    res.json({ success: true });
  })
);

router.delete(
  "/requests/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const target = await StudentRequest.findByPk(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: "Không tìm thấy đơn từ." });
    if (req.user.role === "student" && target.studentId !== req.user.studentId) {
      return res.status(403).json({ success: false, message: "Không thể hủy đơn của sinh viên khác." });
    }
    if (target.status !== "pending") {
      return res.status(400).json({ success: false, message: "Chỉ có thể hủy đơn đang chờ duyệt!" });
    }
    await target.destroy();
    res.json({ success: true });
  })
);

// ================= FINANCE (TUITIONS & SCHOLARSHIPS) =================
router.get(
  "/finance",
  authenticate,
  asyncHandler(async (req, res) => {
    const { semesterId, studentId } = req.query;
    const where = {};
    if (semesterId && semesterId !== "all") {
      where.semesterId = semesterId;
    } else if (!semesterId) {
      const cur = await getCurrentSemester();
      if (cur) where.semesterId = cur.id;
    }
    if (studentId) where.studentId = studentId;

    const [tuitions, scholarships] = await Promise.all([
      Tuition.findAll({
        where,
        include: [
          { model: Student, as: "student", include: [{ model: ClassRoom, as: "classRoom" }] },
          { model: Semester, as: "semester" },
        ],
      }),
      Scholarship.findAll(studentId ? { where: { studentId } } : {}),
    ]);

    res.json(
      tuitions.map((t) => {
        const sch = scholarships.find(
          (sc) => sc.studentId === t.studentId && sc.semesterId === t.semesterId
        );
        const totalFee = Number(t.totalFee);
        const paidAmount = Number(t.paidAmount);
        return {
          id: t.id,
          studentId: t.studentId,
          semesterId: t.semesterId,
          semesterCode: t.semester?.code || "",
          studentName: t.student?.fullName || "Không rõ",
          studentCode: t.student?.studentCode || "",
          className: t.student?.classRoom?.className || "",
          tuitionStatus: t.status,
          totalFee,
          paidAmount,
          tuitionDebt: Math.max(0, totalFee - paidAmount),
          lastRemindedAt: t.lastRemindedAt,
          scholarshipId: sch?.id || null,
          scholarship: sch?.name || null,
          scholarshipAmount: sch ? Number(sch.amount) : 0,
        };
      })
    );
  })
);

router.post(
  "/finance/tuitions",
  authenticate,
  requirePermission("finance.remind"),
  asyncHandler(async (req, res) => {
    const { studentId, semesterId, totalFee = 11500000 } = req.body || {};
    const sem = (semesterId ? await Semester.findByPk(semesterId) : null) || (await getCurrentSemester());
    const fee = Math.max(0, Number(totalFee) || 0);
    const created = await Tuition.create({
      id: makeId("tui"),
      studentId,
      semesterId: sem?.id,
      totalFee: fee,
      paidAmount: 0,
      status: fee === 0 ? "paid" : "unpaid",
      lastRemindedAt: null,
    });
    res.status(201).json({ success: true, tuition: created });
  })
);

router.patch(
  "/finance/tuitions/:id/remind",
  authenticate,
  requirePermission("finance.remind"),
  asyncHandler(async (req, res) => {
    const target = await Tuition.findByPk(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: "Không tìm thấy phiếu học phí." });
    const now = todayDate();
    await target.update({ lastRemindedAt: now });
    const debt = Math.max(0, Number(target.totalFee) - Number(target.paidAmount));
    await notifyStudentByStudentId({
      studentId: target.studentId,
      senderUserId: req.user.id,
      type: "tuition",
      title: "Nhắc nhở hoàn thành học phí học kỳ",
      body: `Bạn còn số dư học phí chưa thanh toán là ${debt.toLocaleString("vi-VN")} đ. Vui lòng hoàn thành trước kỳ thi cuối kỳ.`,
    });
    res.json({ success: true, lastRemindedAt: now });
  })
);

router.patch(
  "/finance/tuitions/:id/confirm-paid",
  authenticate,
  requirePermission("finance.remind"),
  asyncHandler(async (req, res) => {
    const target = await Tuition.findByPk(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: "Không tìm thấy phiếu học phí." });
    await target.update({ paidAmount: target.totalFee, status: "paid" });
    await notifyStudentByStudentId({
      studentId: target.studentId,
      senderUserId: req.user.id,
      type: "tuition",
      title: "Xác nhận hoàn thành học phí học kỳ",
      body: `Hệ thống đã ghi nhận bạn hoàn thành đầy đủ học phí (${Number(target.totalFee).toLocaleString("vi-VN")} đ).`,
    });
    res.json({ success: true });
  })
);

router.post(
  "/finance/tuitions/:id/pay",
  authenticate,
  requirePermission("finance.remind"),
  asyncHandler(async (req, res) => {
    const target = await Tuition.findByPk(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: "Không tìm thấy phiếu học phí." });
    const addAmount = Number(req.body?.amount);
    if (Number.isNaN(addAmount) || addAmount <= 0) {
      return res.status(400).json({ success: false, message: "Số tiền thanh toán phải lớn hơn 0." });
    }
    const totalFee = Number(target.totalFee);
    const nextPaid = Math.min(totalFee, Number(target.paidAmount) + addAmount);
    const nextStatus = nextPaid >= totalFee ? "paid" : "unpaid";
    await target.update({ paidAmount: nextPaid, status: nextStatus });

    const remaining = Math.max(0, totalFee - nextPaid);
    await notifyStudentByStudentId({
      studentId: target.studentId,
      senderUserId: req.user.id,
      type: "tuition",
      title:
        nextStatus === "paid"
          ? "Xác nhận hoàn thành học phí học kỳ"
          : "Ghi nhận thanh toán một phần học phí",
      body:
        nextStatus === "paid"
          ? `Hệ thống đã ghi nhận bạn hoàn thành đầy đủ học phí (${totalFee.toLocaleString("vi-VN")} đ).`
          : `Đã ghi nhận thanh toán ${addAmount.toLocaleString("vi-VN")} đ. Số dư còn nợ: ${remaining.toLocaleString("vi-VN")} đ.`,
    });
    res.json({ success: true, paidAmount: nextPaid, status: nextStatus });
  })
);

router.post(
  "/finance/scholarships",
  authenticate,
  requirePermission("finance.remind"),
  asyncHandler(async (req, res) => {
    const { studentId, semesterId, name, amount = 0 } = req.body || {};
    const sem = (semesterId ? await Semester.findByPk(semesterId) : null) || (await getCurrentSemester());
    const existing = await Scholarship.findOne({ where: { studentId, semesterId: sem.id } });
    if (existing) {
      await existing.update({ name: name.trim(), amount: Number(amount) || 0 });
    } else {
      await Scholarship.create({
        id: makeId("sch"),
        studentId,
        semesterId: sem.id,
        name: name.trim(),
        amount: Number(amount) || 0,
      });
    }
    await notifyStudentByStudentId({
      studentId,
      senderUserId: req.user.id,
      type: "general",
      title: "Chúc mừng bạn nhận học bổng học kỳ!",
      body: `Khoa CNTT chúc mừng bạn đạt: ${name.trim()}.`,
    });
    res.status(201).json({ success: true });
  })
);

router.delete(
  "/finance/scholarships/:id",
  authenticate,
  requirePermission("finance.remind"),
  asyncHandler(async (req, res) => {
    const existing = await Scholarship.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy học bổng." });
    await existing.destroy();
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "REVOKE_SCHOLARSHIP",
      targetType: "scholarship",
      targetId: existing.id,
      detail: `Thu hồi học bổng "${existing.name}"`,
    });
    res.json({ success: true });
  })
);

// ================= EVENTS =================
router.get(
  "/events",
  authenticate,
  asyncHandler(async (req, res) => {
    const { studentId, semesterId } = req.query;
    const where = {};
    if (semesterId) where.semesterId = semesterId;
    const events = await Event.findAll({
      where,
      include: [{ model: EventRegistration, as: "registrations" }],
      order: [["startAt", "DESC"]],
    });
    res.json(
      events.map((ev) => {
        const regs = ev.registrations || [];
        const myReg = studentId ? regs.find((r) => r.studentId === studentId) : null;
        return {
          ...ev.toJSON(),
          date: (ev.startAt || "").replace("T", " ").slice(0, 16),
          registeredCount: regs.length,
          checkedInCount: regs.filter((r) => r.checkedIn).length,
          isRegistered: Boolean(myReg),
          checkedIn: Boolean(myReg?.checkedIn),
        };
      })
    );
  })
);

router.post(
  "/events",
  authenticate,
  requirePermission("notification.send"),
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const sem = (b.semesterId ? await Semester.findByPk(b.semesterId) : null) || (await getCurrentSemester());
    const created = await Event.create({
      id: makeId("ev"),
      semesterId: sem?.id,
      title: (b.title || "").trim(),
      speaker: (b.speaker || "Khoa CNTT").trim(),
      startAt: b.startAt || "2026-12-26T08:30:00",
      location: (b.location || "Hội trường A").trim(),
      points: Number(b.points) || 5,
    });
    await createUserNotification({
      recipientUserId: null,
      senderUserId: req.user.id,
      type: "general",
      title: `Sự kiện mới (+${created.points} ĐRL): ${created.title}`,
      body: `Thời gian: ${created.startAt.replace("T", " ").slice(0, 16)} • Địa điểm: ${created.location}. Đăng ký ngay tại mục Sự Kiện!`,
    });
    res.status(201).json({ success: true, event: created });
  })
);

router.put(
  "/events/:id",
  authenticate,
  requirePermission("notification.send"),
  asyncHandler(async (req, res) => {
    const existing = await Event.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy sự kiện." });
    const b = req.body || {};
    await existing.update({
      title: b.title !== undefined ? b.title.trim() : existing.title,
      speaker: b.speaker !== undefined ? b.speaker.trim() : existing.speaker,
      startAt: b.startAt || existing.startAt,
      location: b.location !== undefined ? b.location.trim() : existing.location,
      points: b.points !== undefined ? Number(b.points) || 0 : existing.points,
    });
    res.json({ success: true });
  })
);

router.delete(
  "/events/:id",
  authenticate,
  requirePermission("notification.send"),
  asyncHandler(async (req, res) => {
    const existing = await Event.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Không tìm thấy sự kiện." });
    await existing.destroy();
    res.json({ success: true });
  })
);

router.post(
  "/events/:id/register",
  authenticate,
  asyncHandler(async (req, res) => {
    const eventId = req.params.id;
    const studentId = req.body?.studentId || req.user.studentId;
    const existing = await EventRegistration.findOne({ where: { eventId, studentId } });
    if (existing) {
      if (existing.checkedIn) {
        return res.status(400).json({
          success: false,
          message: "Bạn đã điểm danh sự kiện này, không thể hủy đăng ký.",
        });
      }
      await existing.destroy();
      return res.json({ success: true, isRegistered: false });
    }
    await EventRegistration.create({
      id: makeId("er"),
      eventId,
      studentId,
      checkedIn: false,
      checkedInAt: null,
    });
    res.json({ success: true, isRegistered: true });
  })
);

router.post(
  "/events/:id/checkin",
  authenticate,
  asyncHandler(async (req, res) => {
    const eventId = req.params.id;
    const studentId = req.body?.studentId || req.user.studentId;
    const now = nowTimestamp();
    const existing = await EventRegistration.findOne({ where: { eventId, studentId } });
    if (existing) {
      await existing.update({ checkedIn: true, checkedInAt: now });
    } else {
      await EventRegistration.create({
        id: makeId("er"),
        eventId,
        studentId,
        checkedIn: true,
        checkedInAt: now,
      });
    }
    res.json({ success: true, checkedInAt: now });
  })
);

router.get(
  "/events/:id/participants",
  authenticate,
  asyncHandler(async (req, res) => {
    const regs = await EventRegistration.findAll({
      where: { eventId: req.params.id },
      include: [{ model: Student, as: "student", include: [{ model: ClassRoom, as: "classRoom" }] }],
    });
    res.json(
      regs.map((r) => ({
        ...r.toJSON(),
        studentCode: r.student?.studentCode || "",
        fullName: r.student?.fullName || "Không rõ",
        className: r.student?.classRoom?.className || "",
      }))
    );
  })
);

// ================= NOTIFICATIONS =================
router.get(
  "/notifications",
  authenticate,
  asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const rows = await Notification.findAll({
      where: { [Op.or]: [{ recipientUserId: null }, { recipientUserId: userId }] },
      include: [
        {
          model: User,
          as: "sender",
          include: [
            { model: Student, as: "student" },
            { model: Lecturer, as: "lecturer" },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    const data = await Promise.all(
      rows.map(async (n) => {
        const senderProfile = await resolveUserDisplay(n.sender);
        return {
          ...n.toJSON(),
          senderName: senderProfile.name,
          isBroadcast: n.recipientUserId === null,
        };
      })
    );
    res.json(data);
  })
);

router.get(
  "/notifications/unread-count",
  authenticate,
  asyncHandler(async (req, res) => {
    const count = await Notification.count({
      where: {
        isRead: false,
        [Op.or]: [{ recipientUserId: null }, { recipientUserId: req.user.id }],
      },
    });
    res.json({ count });
  })
);

router.post(
  "/notifications",
  authenticate,
  requirePermission("notification.send"),
  asyncHandler(async (req, res) => {
    const { recipientUserId = null, type = "general", title, body } = req.body || {};
    const created = await createUserNotification({
      recipientUserId: recipientUserId || null,
      senderUserId: req.user.id,
      type,
      title,
      body,
    });
    await appendAuditLog({
      actorUserId: req.user.id,
      action: "SEND_NOTIFICATION",
      targetType: recipientUserId ? "user" : "broadcast",
      targetId: recipientUserId || "all",
      detail: `Gửi thông báo "${created.title}" (${recipientUserId ? "cá nhân" : "toàn Khoa"})`,
    });
    res.status(201).json({ success: true, notification: created });
  })
);

router.patch(
  "/notifications/:id/read",
  authenticate,
  asyncHandler(async (req, res) => {
    await Notification.update({ isRead: true }, { where: { id: req.params.id } });
    res.json({ success: true });
  })
);

router.patch(
  "/notifications/read-all",
  authenticate,
  asyncHandler(async (req, res) => {
    await Notification.update(
      { isRead: true },
      { where: { [Op.or]: [{ recipientUserId: null }, { recipientUserId: req.user.id }] } }
    );
    res.json({ success: true });
  })
);

router.delete(
  "/notifications/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    await Notification.destroy({ where: { id: req.params.id } });
    res.json({ success: true });
  })
);

// ================= ANALYTICS =================
router.get(
  "/analytics",
  authenticate,
  asyncHandler(async (req, res) => {
    const { startDate, endDate, semesterId } = req.query;
    const semesters = await Semester.findAll();

    let matchedSemesterIds = [];
    let rangeStart = startDate;
    let rangeEnd = endDate;
    let periodLabel = "";

    if (startDate && endDate) {
      matchedSemesterIds = semesters
        .filter((s) => s.startDate <= endDate && s.endDate >= startDate)
        .map((s) => s.id);
      periodLabel = `${startDate} → ${endDate}`;
    } else {
      const target = semesters.find((s) => s.id === semesterId) || (await getCurrentSemester());
      matchedSemesterIds = target ? [target.id] : [];
      rangeStart = target?.startDate || "2026-01-01";
      rangeEnd = target?.endDate || "2026-12-31";
      periodLabel = target ? `${target.code} (${target.startDate} → ${target.endDate})` : "";
    }

    const [
      students,
      totalClasses,
      tuitions,
      attendances,
      warningsCount,
      internshipStudents,
      eventRegs,
      alumniSurveys,
    ] = await Promise.all([
      Student.findAll({
        include: [{ model: Grade, as: "grades", include: [{ model: Subject, as: "subject" }] }],
      }),
      ClassRoom.count(),
      matchedSemesterIds.length > 0
        ? Tuition.findAll({ where: { semesterId: { [Op.in]: matchedSemesterIds } } })
        : [],
      Attendance.findAll({
        where: {
          sessionDate: { [Op.between]: [rangeStart, rangeEnd] },
        },
      }),
      matchedSemesterIds.length > 0
        ? AcademicWarning.count({ where: { semesterId: { [Op.in]: matchedSemesterIds } } })
        : 0,
      matchedSemesterIds.length > 0
        ? Internship.count({ where: { semesterId: { [Op.in]: matchedSemesterIds } } })
        : 0,
      EventRegistration.findAll({
        where: { checkedIn: true },
        include: [{ model: Event, as: "event" }],
      }),
      AlumniSurvey.findAll(),
    ]);

    const totalStudents = students.length;

    // 1. GPA Distribution
    const gpaBuckets = [
      { label: "Xuất sắc (GPA ≥ 3.6)", count: 0, color: "bg-indigo-600" },
      { label: "Giỏi (3.2 - 3.59)", count: 0, color: "bg-blue-500" },
      { label: "Khá (2.5 - 3.19)", count: 0, color: "bg-emerald-500" },
      { label: "Trung bình (2.0 - 2.49)", count: 0, color: "bg-amber-500" },
      { label: "Yếu / Kém (< 2.0)", count: 0, color: "bg-rose-500" },
    ];

    students.forEach((s) => {
      const allGrades = s.grades || [];
      const periodGrades = allGrades.filter((g) => matchedSemesterIds.includes(g.semesterId));
      const targetGrades = periodGrades.length > 0 ? periodGrades : allGrades;
      const credits = targetGrades.reduce((sum, g) => sum + (Number(g.subject?.credits) || 0), 0);
      const weighted = targetGrades.reduce(
        (sum, g) => sum + (Number(g.score) || 0) * (Number(g.subject?.credits) || 0),
        0
      );
      const gpa4 = credits > 0 ? ((weighted / credits) / 10) * 4 : 0;
      if (gpa4 >= 3.6) gpaBuckets[0].count += 1;
      else if (gpa4 >= 3.2) gpaBuckets[1].count += 1;
      else if (gpa4 >= 2.5) gpaBuckets[2].count += 1;
      else if (gpa4 >= 2.0) gpaBuckets[3].count += 1;
      else gpaBuckets[4].count += 1;
    });

    // 2. DRL Distribution
    const drlBuckets = [
      { label: "Xuất sắc (≥ 90 đ)", count: 0, color: "bg-indigo-500" },
      { label: "Tốt (80 - 89 đ)", count: 0, color: "bg-emerald-500" },
      { label: "Khá (65 - 79 đ)", count: 0, color: "bg-amber-500" },
      { label: "Trung bình / Yếu (< 65 đ)", count: 0, color: "bg-rose-500" },
    ];

    students.forEach((s) => {
      const bonus = eventRegs
        .filter((reg) => reg.studentId === s.id && reg.event)
        .reduce((sum, reg) => {
          const evDate = (reg.event.startAt || "").slice(0, 10);
          if (rangeStart && evDate < rangeStart) return sum;
          if (rangeEnd && evDate > rangeEnd) return sum;
          return sum + (Number(reg.event.points) || 0);
        }, 0);
      const drl = Math.min(100, 70 + bonus);
      if (drl >= 90) drlBuckets[0].count += 1;
      else if (drl >= 80) drlBuckets[1].count += 1;
      else if (drl >= 65) drlBuckets[2].count += 1;
      else drlBuckets[3].count += 1;
    });

    const totalFee = tuitions.reduce((sum, t) => sum + Number(t.totalFee), 0);
    const totalPaid = tuitions.reduce((sum, t) => sum + Number(t.paidAmount), 0);
    const totalDebt = Math.max(0, totalFee - totalPaid);
    const paidRate = totalFee > 0 ? ((totalPaid / totalFee) * 100).toFixed(1) : "0.0";

    const totalAtt = attendances.length;
    const presentOrLate = attendances.filter(
      (a) => a.status === "present" || a.status === "late"
    ).length;
    const attendanceRate =
      totalAtt > 0 ? `${Math.round((presentOrLate / totalAtt) * 100)}%` : "Chưa có";

    const activeCount = students.filter((s) => s.status === "active").length;
    const matchedSurvey =
      alumniSurveys.find((sv) => matchedSemesterIds.includes(sv.semesterId)) ||
      alumniSurveys[0] || { rightField: 0, otherField: 0, postGrad: 0, sampleSize: 0, surveyYear: 2026 };

    res.json({
      periodLabel,
      rangeStart,
      rangeEnd,
      kpis: {
        totalStudents: String(totalStudents),
        totalClasses,
        activeRate: totalStudents > 0 ? `${((activeCount / totalStudents) * 100).toFixed(1)}%` : "0%",
        warningsCount: `${warningsCount} SV`,
        internshipRate:
          totalStudents > 0 ? `${Math.round((internshipStudents / totalStudents) * 100)}%` : "0%",
        internshipDetail: `${internshipStudents}/${totalStudents} SV đang/đã OJT`,
        attendanceRate,
        attendanceDetail: `${presentOrLate}/${totalAtt} lượt có mặt/trễ`,
      },
      gpaBreakdown: gpaBuckets.map((b) => ({
        ...b,
        percentage: totalStudents > 0 ? Math.round((b.count / totalStudents) * 100) : 0,
      })),
      drlBreakdown: drlBuckets.map((b) => ({
        ...b,
        percentage: totalStudents > 0 ? Math.round((b.count / totalStudents) * 100) : 0,
      })),
      tuitionStat: {
        percentage: `${paidRate}%`,
        rawPercentage: Number(paidRate),
        totalDebt: `${totalDebt.toLocaleString("vi-VN")} đ`,
      },
      alumniSurvey: {
        rightField: matchedSurvey.rightField,
        otherField: matchedSurvey.otherField,
        postGrad: matchedSurvey.postGrad,
        sampleSize: matchedSurvey.sampleSize,
        surveyYear: matchedSurvey.surveyYear,
      },
    });
  })
);

export default router;
