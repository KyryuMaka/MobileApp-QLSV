import {
  AuditLog,
  Semester,
  Student,
  ClassRoom,
  Major,
  Lecturer,
  Grade,
  Subject,
  GraduationStandard,
  Tuition,
  Scholarship,
  Event,
  EventRegistration,
  Notification,
  User,
} from "../models/index.js";

export const makeId = (prefix) =>
  `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

export const todayDate = () => new Date().toISOString().slice(0, 10);
export const nowISO = () => new Date().toISOString().slice(0, 19);
export const nowTimestamp = () =>
  new Date().toISOString().slice(0, 16).replace("T", " ");

export const formatLecturer = (lec) =>
  lec ? `${lec.degree} ${lec.fullName}` : "Chưa phân công";

export const getCurrentSemester = async () => {
  const current = await Semester.findOne({ where: { isCurrent: true } });
  if (current) return current;
  return Semester.findOne({ order: [["startDate", "DESC"]] });
};

export const appendAuditLog = async ({
  actorUserId = null,
  action,
  targetType,
  targetId = null,
  detail,
}) => {
  await AuditLog.create({
    id: makeId("log"),
    actorUserId,
    action,
    targetType,
    targetId,
    detail,
    createdAt: nowTimestamp(),
  });
};

export const createUserNotification = async ({
  recipientUserId = null,
  senderUserId = null,
  type = "general",
  title,
  body,
}) => {
  return Notification.create({
    id: makeId("ntf"),
    recipientUserId,
    senderUserId,
    type,
    title: title.trim(),
    body: body.trim(),
    isRead: false,
    createdAt: nowISO(),
  });
};

export const resolveUserDisplay = async (account) => {
  if (!account) return { name: "Hệ thống", code: "", avatar: null };

  if (account.role === "student") {
    const stu =
      account.student ||
      (account.studentId ? await Student.findByPk(account.studentId) : null);
    return {
      name: stu?.fullName || account.displayName || account.username,
      code: stu?.studentCode || account.username,
      avatar: stu?.avatar || account.avatar || null,
    };
  }

  const lec =
    account.lecturer ||
    (account.lecturerId ? await Lecturer.findByPk(account.lecturerId) : null);
  if (lec) {
    return {
      name: `${formatLecturer(lec)} (${lec.title})`,
      code: lec.lecturerCode,
      avatar: lec.avatar || account.avatar || null,
    };
  }

  return {
    name: account.displayName || account.username,
    code: account.username.toUpperCase(),
    avatar: account.avatar || null,
  };
};

export const calculateStudentDrl = async (studentId, semesterId = null) => {
  const regs = await EventRegistration.findAll({
    where: { studentId, checkedIn: true },
    include: [{ model: Event, as: "event" }],
  });
  const bonus = regs.reduce((sum, reg) => {
    if (!reg.event) return sum;
    if (semesterId && reg.event.semesterId !== semesterId) return sum;
    return sum + (Number(reg.event.points) || 0);
  }, 0);
  return Math.min(100, 70 + bonus);
};

export const fetchJoinedStudentById = async (idOrCode) => {
  const student = await Student.findOne({
    where: idOrCode.startsWith("stu")
      ? { id: idOrCode }
      : { studentCode: idOrCode },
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

  if (!student) {
    // Fallback tìm theo cả id lẫn studentCode
    const fallback = await Student.findByPk(idOrCode, {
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
    if (!fallback) return null;
    return formatJoinedStudent(fallback);
  }
  return formatJoinedStudent(student);
};

export const formatJoinedStudent = async (student) => {
  const plain = student.toJSON ? student.toJSON() : student;
  const cls = plain.classRoom;
  const major = cls?.major;
  const advisor = cls?.advisor;
  const currentSem = await getCurrentSemester();

  const grades = (plain.grades || []).map((g) => ({
    id: g.id,
    studentId: g.studentId,
    subjectId: g.subjectId,
    subjectCode: g.subject?.subjectCode || "",
    subject: g.subject?.name || "Học phần",
    credits: g.subject?.credits || 0,
    score: g.score,
    semesterId: g.semesterId,
    semesterCode: g.semester?.code || "HK1",
    semester: g.semester?.code || "HK1",
  }));

  const totalCredits = grades.reduce((sum, g) => sum + (Number(g.credits) || 0), 0);
  const weightedSum = grades.reduce(
    (sum, g) => sum + (Number(g.score) || 0) * (Number(g.credits) || 0),
    0
  );
  const gpa10 = totalCredits > 0 ? Number((weightedSum / totalCredits).toFixed(2)) : 0;
  const gpa4 = totalCredits > 0 ? Number(((gpa10 / 10) * 4).toFixed(2)) : 0;

  const [tuition, scholarships, drlPoints, account] = await Promise.all([
    currentSem
      ? Tuition.findOne({ where: { studentId: plain.id, semesterId: currentSem.id } })
      : null,
    currentSem
      ? Scholarship.findAll({ where: { studentId: plain.id, semesterId: currentSem.id } })
      : [],
    calculateStudentDrl(plain.id),
    User.findOne({ where: { studentId: plain.id }, attributes: ["id", "username", "isActive"] }),
  ]);

  const tuitionPlain = tuition ? tuition.toJSON() : null;
  const tuitionDebt = tuitionPlain
    ? Math.max(0, Number(tuitionPlain.totalFee) - Number(tuitionPlain.paidAmount))
    : 0;

  return {
    id: plain.id,
    studentCode: plain.studentCode,
    fullName: plain.fullName,
    gender: plain.gender,
    dob: plain.dob,
    email: plain.email,
    phone: plain.phone,
    address: plain.address,
    classId: plain.classId,
    status: plain.status,
    avatar: plain.avatar,
    accountId: account?.id || null,
    accountUsername: account?.username || plain.studentCode,
    accountActive: account ? account.isActive : true,
    className: cls?.className || "Chưa xếp lớp",
    courseYear: cls?.courseYear || "K20",
    majorId: major?.id || null,
    major: major?.name || "Chưa phân ngành",
    advisorId: advisor?.id || null,
    advisorName: formatLecturer(advisor),
    grades,
    gpa10,
    gpa4,
    totalCredits,
    drlPoints,
    graduationStandards: plain.graduationStandards || [],
    currentTuition: tuitionPlain
      ? {
          ...tuitionPlain,
          totalFee: Number(tuitionPlain.totalFee),
          paidAmount: Number(tuitionPlain.paidAmount),
          tuitionDebt,
          tuitionStatus: tuitionPlain.status,
        }
      : { totalFee: 0, paidAmount: 0, tuitionDebt: 0, tuitionStatus: "paid" },
    scholarships: scholarships.map((sc) => ({
      ...sc.toJSON(),
      amount: Number(sc.amount),
    })),
  };
};

export const notifyStudentByStudentId = async ({
  studentId,
  senderUserId,
  type,
  title,
  body,
}) => {
  const stuUser = await User.findOne({ where: { studentId } });
  if (!stuUser) return null;
  return createUserNotification({
    recipientUserId: stuUser.id,
    senderUserId,
    type,
    title,
    body,
  });
};
