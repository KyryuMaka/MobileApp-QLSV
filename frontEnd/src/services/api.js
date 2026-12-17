// src/services/api.js
// Tầng dịch vụ giả lập Database quan hệ từ 26 bảng tĩnh trong src/data/tables/
// Khi chuyển sang Backend + SQL, chỉ cần thay phần thân các hàm này bằng lời gọi axios tới REST API.

import {
  USERS_TABLE,
  PERMISSIONS_TABLE,
  ROLE_PERMISSIONS_TABLE,
  AUDIT_LOGS_TABLE,
  MAJORS_TABLE,
  SEMESTERS_TABLE,
  LECTURERS_TABLE,
  CLASSES_TABLE,
  SUBJECTS_TABLE,
  STUDENTS_TABLE,
  GRADES_TABLE,
  TIMETABLES_TABLE,
  GRADUATION_STANDARDS_TABLE,
  ACADEMIC_WARNINGS_TABLE,
  STUDENT_REQUESTS_TABLE,
  THESES_TABLE,
  INTERNSHIPS_TABLE,
  SCIENTIFIC_RESEARCH_TABLE,
  TUITIONS_TABLE,
  SCHOLARSHIPS_TABLE,
  EVENTS_TABLE,
  EVENT_REGISTRATIONS_TABLE,
  NOTIFICATIONS_TABLE,
  ATTENDANCES_TABLE,
  EXAMS_TABLE,
  ALUMNI_SURVEYS_TABLE,
} from "../data/tables/index.js";

// In-memory tables (mô phỏng các bảng SQL có thể đọc / ghi trong phiên chạy app)
let usersDb = [...USERS_TABLE];
let rolePermissionsDb = [...ROLE_PERMISSIONS_TABLE];
let auditLogsDb = [...AUDIT_LOGS_TABLE];
let majorsDb = [...MAJORS_TABLE];
let semestersDb = [...SEMESTERS_TABLE];
let lecturersDb = [...LECTURERS_TABLE];
let classesDb = [...CLASSES_TABLE];
let subjectsDb = [...SUBJECTS_TABLE];
let studentsDb = [...STUDENTS_TABLE];
let gradesDb = [...GRADES_TABLE];
let timetablesDb = [...TIMETABLES_TABLE];
let graduationStandardsDb = [...GRADUATION_STANDARDS_TABLE];
let academicWarningsDb = [...ACADEMIC_WARNINGS_TABLE];
let studentRequestsDb = [...STUDENT_REQUESTS_TABLE];
let thesesDb = [...THESES_TABLE];
let internshipsDb = [...INTERNSHIPS_TABLE];
let scientificResearchDb = [...SCIENTIFIC_RESEARCH_TABLE];
let tuitionsDb = [...TUITIONS_TABLE];
let scholarshipsDb = [...SCHOLARSHIPS_TABLE];
let eventsDb = [...EVENTS_TABLE];
let eventRegistrationsDb = [...EVENT_REGISTRATIONS_TABLE];
let notificationsDb = [...NOTIFICATIONS_TABLE];
let attendancesDb = [...ATTENDANCES_TABLE];
let examsDb = [...EXAMS_TABLE];
let alumniSurveysDb = [...ALUMNI_SURVEYS_TABLE];

const simulateDelay = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

// ================= HELPERS JOIN QUAN HỆ =================
const getCurrentSemester = () => semestersDb.find((s) => s.isCurrent) || semestersDb[0];

const formatLecturer = (lec) => (lec ? `${lec.degree} ${lec.fullName}` : "Chưa phân công");

const calculateStudentDrl = (studentId, semesterId = null) => {
  const baseScore = 70;
  const bonus = eventRegistrationsDb
    .filter((reg) => reg.studentId === studentId && reg.checkedIn)
    .reduce((sum, reg) => {
      const ev = eventsDb.find((e) => e.id === reg.eventId);
      if (!ev) return sum;
      if (semesterId && ev.semesterId !== semesterId) return sum;
      return sum + (Number(ev.points) || 0);
    }, 0);
  return Math.min(100, baseScore + bonus);
};

const joinStudent = (student) => {
  if (!student) return null;
  const cls = classesDb.find((c) => c.id === student.classId);
  const major = majorsDb.find((m) => m.id === cls?.majorId);
  const advisor = lecturersDb.find((l) => l.id === cls?.advisorId);
  const currentSem = getCurrentSemester();

  const grades = gradesDb
    .filter((g) => g.studentId === student.id)
    .map((g) => {
      const sub = subjectsDb.find((s) => s.id === g.subjectId);
      const sem = semestersDb.find((s) => s.id === g.semesterId);
      return {
        id: g.id,
        studentId: g.studentId,
        subjectId: g.subjectId,
        subjectCode: sub?.subjectCode || "",
        subject: sub?.name || "Học phần",
        credits: sub?.credits || 0,
        score: g.score,
        semesterId: g.semesterId,
        semesterCode: sem?.code || "HK1",
        semester: sem?.code || "HK1",
      };
    });

  const graduationStandards = graduationStandardsDb.filter((gs) => gs.studentId === student.id);

  const tuition = tuitionsDb.find(
    (t) => t.studentId === student.id && t.semesterId === currentSem?.id
  );
  const tuitionDebt = tuition ? Math.max(0, tuition.totalFee - tuition.paidAmount) : 0;

  const scholarships = scholarshipsDb.filter(
    (sc) => sc.studentId === student.id && sc.semesterId === currentSem?.id
  );

  const totalCredits = grades.reduce((sum, g) => sum + (Number(g.credits) || 0), 0);
  const weightedSum = grades.reduce((sum, g) => sum + (Number(g.score) || 0) * (Number(g.credits) || 0), 0);
  const gpa10 = totalCredits > 0 ? Number((weightedSum / totalCredits).toFixed(2)) : 0;
  const gpa4 = totalCredits > 0 ? Number(((gpa10 / 10) * 4).toFixed(2)) : 0;

  return {
    ...student,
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
    drlPoints: calculateStudentDrl(student.id),
    graduationStandards,
    currentTuition: tuition
      ? { ...tuition, tuitionDebt, tuitionStatus: tuition.status }
      : { totalFee: 0, paidAmount: 0, tuitionDebt: 0, tuitionStatus: "paid" },
    scholarships,
  };
};

// ================= 1. XÁC THỰC & PHÂN QUYỀN (AUTH & RBAC) =================
const resolveUserDisplay = (account) => {
  if (!account) return { name: "Hệ thống", code: "", avatar: null };
  if (account.role === "student") {
    const stu = studentsDb.find((s) => s.id === account.studentId);
    return {
      name: stu?.fullName || account.displayName || account.username,
      code: stu?.studentCode || account.username,
      avatar: stu?.avatar || account.avatar || null,
    };
  }
  const lec = lecturersDb.find((l) => l.id === account.lecturerId);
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

const appendAuditLog = ({ actorUserId, action, targetType, targetId, detail }) => {
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  auditLogsDb.unshift({
    id: `log_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    actorUserId: actorUserId || "usr0",
    action,
    targetType,
    targetId,
    detail,
    createdAt: now,
  });
};

export const hasPermission = (role, permissionKey) => {
  if (!role) return false;
  if (role === "super_admin") return true; // Super Admin luôn có toàn quyền hệ thống
  const rule = rolePermissionsDb.find(
    (rp) => rp.role === role && rp.permissionKey === permissionKey
  );
  return Boolean(rule?.allowed);
};

export const authenticateUser = (username, password) => {
  const account = usersDb.find(
    (u) =>
      u.username.toLowerCase() === username.trim().toLowerCase() &&
      u.password === password
  );

  if (!account) {
    return { success: false, message: "Tài khoản hoặc mật khẩu không chính xác!" };
  }

  if (!account.isActive) {
    return {
      success: false,
      message: "Tài khoản này đang bị khóa. Vui lòng liên hệ bộ phận IT (Super Admin)!",
    };
  }

  const profile = resolveUserDisplay(account);
  const stu = account.studentId
    ? studentsDb.find((s) => s.id === account.studentId)
    : null;

  return {
    success: true,
    user: {
      id: account.id,
      username: account.username,
      role: account.role,
      studentId: stu?.id || null,
      studentCode: stu?.studentCode || (account.role === "student" ? account.username : null),
      lecturerId: account.lecturerId || null,
      name: profile.name,
      avatar: profile.avatar,
    },
  };
};

// ================= 1B. QUẢN TRỊ TÀI KHOẢN, PHÂN QUYỀN & AUDIT LOG (SUPER ADMIN) =================
export const fetchUsers = async () => {
  await simulateDelay(80);
  return usersDb.map((u) => {
    const profile = resolveUserDisplay(u);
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
  });
};

export const createUser = async (
  { username, password = "123", role = "student", studentId = null, lecturerId = null, displayName = null },
  actorUserId = "usr0"
) => {
  await simulateDelay(80);
  const cleanUsername = (username || "").trim();
  if (!cleanUsername) {
    return { success: false, message: "Tên đăng nhập không được để trống!" };
  }
  if (usersDb.some((u) => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
    return { success: false, message: `Tên đăng nhập "${cleanUsername}" đã tồn tại!` };
  }
  if (!password || password.length < 3) {
    return { success: false, message: "Mật khẩu phải có ít nhất 3 ký tự!" };
  }

  const created = {
    id: `usr_${Date.now()}`,
    username: cleanUsername,
    password,
    role,
    lecturerId: role === "lecturer" || role === "admin" ? lecturerId || null : null,
    studentId: role === "student" ? studentId || null : null,
    displayName: displayName?.trim() || null,
    avatar: null,
    isActive: true,
  };
  usersDb.push(created);

  appendAuditLog({
    actorUserId,
    action: "CREATE_USER",
    targetType: "user",
    targetId: created.id,
    detail: `Tạo tài khoản mới "${created.username}" với vai trò ${created.role}`,
  });

  const profile = resolveUserDisplay(created);
  return {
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
  };
};

export const updateUserRole = async (userId, newRole, actorUserId) => {
  await simulateDelay(80);
  if (userId === actorUserId && newRole !== "super_admin") {
    return {
      success: false,
      message: "Không thể tự hạ quyền Super Admin của chính mình!",
    };
  }
  const target = usersDb.find((u) => u.id === userId);
  if (!target) return { success: false, message: "Không tìm thấy tài khoản." };

  const oldRole = target.role;
  usersDb = usersDb.map((u) => (u.id === userId ? { ...u, role: newRole } : u));
  appendAuditLog({
    actorUserId,
    action: "UPDATE_ROLE",
    targetType: "user",
    targetId: userId,
    detail: `Đổi vai trò tài khoản "${target.username}" từ ${oldRole} → ${newRole}`,
  });
  return { success: true };
};

export const toggleUserActive = async (userId, actorUserId) => {
  await simulateDelay(80);
  if (userId === actorUserId) {
    return {
      success: false,
      message: "Không thể tự khóa tài khoản đang đăng nhập!",
    };
  }
  const target = usersDb.find((u) => u.id === userId);
  if (!target) return { success: false, message: "Không tìm thấy tài khoản." };

  const nextActive = !target.isActive;
  usersDb = usersDb.map((u) => (u.id === userId ? { ...u, isActive: nextActive } : u));
  appendAuditLog({
    actorUserId,
    action: nextActive ? "UNLOCK_USER" : "LOCK_USER",
    targetType: "user",
    targetId: userId,
    detail: `${nextActive ? "Mở khóa" : "Khóa"} tài khoản "${target.username}"`,
  });
  return { success: true, isActive: nextActive };
};

export const resetUserPassword = async (userId, newPassword = "123", actorUserId) => {
  await simulateDelay(80);
  const target = usersDb.find((u) => u.id === userId);
  if (!target) return { success: false, message: "Không tìm thấy tài khoản." };

  usersDb = usersDb.map((u) => (u.id === userId ? { ...u, password: newPassword } : u));
  appendAuditLog({
    actorUserId,
    action: "RESET_PASSWORD",
    targetType: "user",
    targetId: userId,
    detail: `Đặt lại mật khẩu mặc định cho tài khoản "${target.username}"`,
  });
  return { success: true };
};

export const deleteUser = async (userId, actorUserId) => {
  await simulateDelay(80);
  if (userId === actorUserId) {
    return { success: false, message: "Không thể tự xóa tài khoản đang đăng nhập!" };
  }
  const target = usersDb.find((u) => u.id === userId);
  if (!target) return { success: false, message: "Không tìm thấy tài khoản." };

  usersDb = usersDb.filter((u) => u.id !== userId);
  notificationsDb = notificationsDb.filter((n) => n.recipientUserId !== userId);
  appendAuditLog({
    actorUserId,
    action: "DELETE_USER",
    targetType: "user",
    targetId: userId,
    detail: `Xóa tài khoản "${target.username}" (${target.role})`,
  });
  return { success: true };
};

export const fetchRolePermissions = async () => {
  await simulateDelay(60);
  return {
    definitions: PERMISSIONS_TABLE.map((p) => ({ ...p, group: p.groupName })),
    matrix: [...rolePermissionsDb],
  };
};

export const toggleRolePermission = async (role, permissionKey, actorUserId) => {
  await simulateDelay(60);
  if (role === "super_admin") {
    return {
      success: false,
      message: "Không thể tắt quyền của vai trò Super Admin!",
    };
  }
  const existing = rolePermissionsDb.find(
    (rp) => rp.role === role && rp.permissionKey === permissionKey
  );
  const nextAllowed = existing ? !existing.allowed : true;
  if (existing) {
    rolePermissionsDb = rolePermissionsDb.map((rp) =>
      rp.id === existing.id ? { ...rp, allowed: nextAllowed } : rp
    );
  } else {
    rolePermissionsDb.push({
      id: `rp_${Date.now()}`,
      role,
      permissionKey,
      allowed: nextAllowed,
    });
  }
  appendAuditLog({
    actorUserId,
    action: "UPDATE_PERMISSION",
    targetType: "role",
    targetId: role,
    detail: `${nextAllowed ? "Bật" : "Tắt"} quyền "${permissionKey}" cho vai trò ${role}`,
  });
  return { success: true, allowed: nextAllowed };
};

export const fetchAuditLogs = async () => {
  await simulateDelay(60);
  return auditLogsDb.map((log) => {
    const actor = usersDb.find((u) => u.id === log.actorUserId);
    const actorProfile = resolveUserDisplay(actor);
    return {
      ...log,
      actorName: actorProfile.name,
      actorUsername: actor?.username || "system",
    };
  });
};

// ================= 2. DANH MỤC NỀN (MASTER DATA: MAJORS, SEMESTERS, SUBJECTS) =================
export const fetchMajors = async () => {
  await simulateDelay(50);
  return majorsDb.map((m) => ({
    ...m,
    classCount: classesDb.filter((c) => c.majorId === m.id).length,
    subjectCount: subjectsDb.filter((s) => s.majorId === m.id).length,
  }));
};

export const createMajor = async ({ code, name }, actorUserId = null) => {
  await simulateDelay(70);
  const cleanCode = (code || "").trim().toUpperCase();
  const cleanName = (name || "").trim();
  if (!cleanCode || !cleanName) {
    return { success: false, message: "Mã ngành và tên chuyên ngành không được để trống!" };
  }
  if (majorsDb.some((m) => m.code.toUpperCase() === cleanCode)) {
    return { success: false, message: `Mã chuyên ngành ${cleanCode} đã tồn tại!` };
  }
  const created = { id: `maj_${Date.now()}`, code: cleanCode, name: cleanName };
  majorsDb.push(created);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "CREATE_MAJOR",
      targetType: "major",
      targetId: created.id,
      detail: `Thêm chuyên ngành ${created.code} - ${created.name}`,
    });
  }
  return { success: true, major: created };
};

export const updateMajor = async (id, { code, name }, actorUserId = null) => {
  await simulateDelay(70);
  const existing = majorsDb.find((m) => m.id === id);
  if (!existing) return { success: false, message: "Không tìm thấy chuyên ngành." };
  const cleanCode = (code ?? existing.code).trim().toUpperCase();
  const cleanName = (name ?? existing.name).trim();
  if (!cleanCode || !cleanName) {
    return { success: false, message: "Mã ngành và tên chuyên ngành không được để trống!" };
  }
  if (majorsDb.some((m) => m.id !== id && m.code.toUpperCase() === cleanCode)) {
    return { success: false, message: `Mã chuyên ngành ${cleanCode} đã tồn tại!` };
  }
  majorsDb = majorsDb.map((m) =>
    m.id === id ? { ...m, code: cleanCode, name: cleanName } : m
  );
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "UPDATE_MAJOR",
      targetType: "major",
      targetId: id,
      detail: `Cập nhật chuyên ngành ${cleanCode} - ${cleanName}`,
    });
  }
  return { success: true };
};

export const deleteMajor = async (id, actorUserId = null) => {
  await simulateDelay(70);
  const existing = majorsDb.find((m) => m.id === id);
  if (!existing) return { success: false, message: "Không tìm thấy chuyên ngành." };
  if (classesDb.some((c) => c.majorId === id)) {
    return { success: false, message: "Không thể xóa chuyên ngành đang có lớp sinh hoạt trực thuộc!" };
  }
  if (subjectsDb.some((s) => s.majorId === id)) {
    return { success: false, message: "Không thể xóa chuyên ngành đang có môn học trực thuộc!" };
  }
  majorsDb = majorsDb.filter((m) => m.id !== id);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "DELETE_MAJOR",
      targetType: "major",
      targetId: id,
      detail: `Xóa chuyên ngành ${existing.code} - ${existing.name}`,
    });
  }
  return { success: true };
};

export const fetchSemesters = async () => {
  await simulateDelay(50);
  return [...semestersDb];
};

export const createSemester = async (
  { code, name, startDate, endDate, isCurrent = false },
  actorUserId = null
) => {
  await simulateDelay(70);
  const cleanCode = (code || "").trim().toUpperCase();
  const cleanName = (name || "").trim();
  if (!cleanCode || !cleanName || !startDate || !endDate) {
    return { success: false, message: "Vui lòng nhập đủ mã học kỳ, tên, ngày bắt đầu và ngày kết thúc." };
  }
  if (semestersDb.some((s) => s.code.toUpperCase() === cleanCode)) {
    return { success: false, message: `Mã học kỳ ${cleanCode} đã tồn tại!` };
  }
  if (isCurrent) {
    semestersDb = semestersDb.map((s) => ({ ...s, isCurrent: false }));
  }
  const created = {
    id: `sem_${Date.now()}`,
    code: cleanCode,
    name: cleanName,
    startDate: startDate.trim(),
    endDate: endDate.trim(),
    isCurrent: Boolean(isCurrent),
  };
  semestersDb.push(created);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "CREATE_SEMESTER",
      targetType: "semester",
      targetId: created.id,
      detail: `Tạo học kỳ mới ${created.code} (${created.startDate} → ${created.endDate})`,
    });
  }
  return { success: true, semester: created };
};

export const updateSemester = async (
  id,
  { code, name, startDate, endDate },
  actorUserId = null
) => {
  await simulateDelay(70);
  const existing = semestersDb.find((s) => s.id === id);
  if (!existing) return { success: false, message: "Không tìm thấy học kỳ." };
  const cleanCode = (code ?? existing.code).trim().toUpperCase();
  const cleanName = (name ?? existing.name).trim();
  if (!cleanCode || !cleanName) {
    return { success: false, message: "Mã và tên học kỳ không được để trống." };
  }
  if (semestersDb.some((s) => s.id !== id && s.code.toUpperCase() === cleanCode)) {
    return { success: false, message: `Mã học kỳ ${cleanCode} đã tồn tại!` };
  }
  semestersDb = semestersDb.map((s) =>
    s.id === id
      ? {
          ...s,
          code: cleanCode,
          name: cleanName,
          startDate: (startDate ?? s.startDate).trim(),
          endDate: (endDate ?? s.endDate).trim(),
        }
      : s
  );
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "UPDATE_SEMESTER",
      targetType: "semester",
      targetId: id,
      detail: `Cập nhật học kỳ ${cleanCode}`,
    });
  }
  return { success: true };
};

export const setCurrentSemester = async (id, actorUserId = null) => {
  await simulateDelay(60);
  const existing = semestersDb.find((s) => s.id === id);
  if (!existing) return { success: false, message: "Không tìm thấy học kỳ." };
  semestersDb = semestersDb.map((s) => ({ ...s, isCurrent: s.id === id }));
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "SET_CURRENT_SEMESTER",
      targetType: "semester",
      targetId: id,
      detail: `Đặt học kỳ hiện tại thành ${existing.code}`,
    });
  }
  return { success: true };
};

export const deleteSemester = async (id, actorUserId = null) => {
  await simulateDelay(70);
  const existing = semestersDb.find((s) => s.id === id);
  if (!existing) return { success: false, message: "Không tìm thấy học kỳ." };
  if (existing.isCurrent) {
    return { success: false, message: "Không thể xóa học kỳ đang là học kỳ hiện tại!" };
  }
  const hasUsage =
    gradesDb.some((g) => g.semesterId === id) ||
    timetablesDb.some((t) => t.semesterId === id) ||
    examsDb.some((e) => e.semesterId === id) ||
    tuitionsDb.some((t) => t.semesterId === id);
  if (hasUsage) {
    return { success: false, message: "Không thể xóa học kỳ đã có dữ liệu điểm, TKB, lịch thi hoặc học phí!" };
  }
  semestersDb = semestersDb.filter((s) => s.id !== id);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "DELETE_SEMESTER",
      targetType: "semester",
      targetId: id,
      detail: `Xóa học kỳ ${existing.code}`,
    });
  }
  return { success: true };
};

const joinLecturer = (lec) => {
  if (!lec) return null;
  const advisedClasses = classesDb
    .filter((c) => c.advisorId === lec.id)
    .map((c) => c.className);
  const thesisCount = thesesDb.filter((t) => t.mentorId === lec.id).length;
  const internshipCount = internshipsDb.filter((i) => i.supervisorId === lec.id).length;
  const researchCount = scientificResearchDb.filter((r) => r.mentorId === lec.id).length;
  const teachingCount = timetablesDb.filter((tt) => tt.lecturerId === lec.id).length;
  const account = usersDb.find((u) => u.lecturerId === lec.id);

  return {
    ...lec,
    displayName: formatLecturer(lec),
    advisedClasses,
    thesisCount,
    internshipCount,
    researchCount,
    teachingCount,
    accountUsername: account?.username || null,
    accountRole: account?.role || null,
    accountActive: account ? account.isActive : null,
  };
};

export const fetchLecturers = async () => {
  await simulateDelay(80);
  return lecturersDb.map(joinLecturer);
};

export const createLecturer = async (data, actorUserId = null) => {
  await simulateDelay(100);
  const code = data.lecturerCode.trim().toUpperCase();
  if (lecturersDb.some((l) => l.lecturerCode.toUpperCase() === code)) {
    return { success: false, message: `Mã giảng viên ${code} đã tồn tại!` };
  }
  const created = {
    id: `lec_${Date.now()}`,
    lecturerCode: code,
    fullName: data.fullName.trim(),
    degree: data.degree || "ThS.",
    title: data.title || "Giảng viên",
    email: data.email?.trim() || "",
    phone: data.phone?.trim() || "",
    avatar:
      data.avatar ||
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
  };
  lecturersDb.unshift(created);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "CREATE_LECTURER",
      targetType: "lecturer",
      targetId: created.id,
      detail: `Thêm giảng viên mới ${formatLecturer(created)} (${created.lecturerCode})`,
    });
  }
  return { success: true, lecturer: joinLecturer(created) };
};

export const updateLecturer = async (id, data, actorUserId = null) => {
  await simulateDelay(100);
  const existing = lecturersDb.find((l) => l.id === id);
  if (!existing) return { success: false, message: "Không tìm thấy giảng viên." };

  lecturersDb = lecturersDb.map((l) =>
    l.id === id
      ? {
          ...l,
          fullName: data.fullName?.trim() ?? l.fullName,
          degree: data.degree ?? l.degree,
          title: data.title ?? l.title,
          email: data.email?.trim() ?? l.email,
          phone: data.phone?.trim() ?? l.phone,
        }
      : l
  );
  const updated = lecturersDb.find((l) => l.id === id);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "UPDATE_LECTURER",
      targetType: "lecturer",
      targetId: id,
      detail: `Cập nhật hồ sơ giảng viên ${formatLecturer(updated)} (${updated.lecturerCode})`,
    });
  }
  return { success: true, lecturer: joinLecturer(updated) };
};

export const deleteLecturer = async (id, actorUserId = null) => {
  await simulateDelay(100);
  const existing = lecturersDb.find((l) => l.id === id);
  if (!existing) return { success: false, message: "Không tìm thấy giảng viên." };

  lecturersDb = lecturersDb.filter((l) => l.id !== id);
  // Gỡ liên kết khóa ngoại để tránh tham chiếu gãy
  classesDb = classesDb.map((c) => (c.advisorId === id ? { ...c, advisorId: null } : c));
  thesesDb = thesesDb.map((t) => (t.mentorId === id ? { ...t, mentorId: null } : t));
  internshipsDb = internshipsDb.map((i) =>
    i.supervisorId === id ? { ...i, supervisorId: null } : i
  );
  scientificResearchDb = scientificResearchDb.map((r) =>
    r.mentorId === id ? { ...r, mentorId: null } : r
  );
  timetablesDb = timetablesDb.map((tt) =>
    tt.lecturerId === id ? { ...tt, lecturerId: null } : tt
  );
  usersDb = usersDb.map((u) => (u.lecturerId === id ? { ...u, lecturerId: null } : u));

  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "DELETE_LECTURER",
      targetType: "lecturer",
      targetId: id,
      detail: `Xóa hồ sơ giảng viên ${formatLecturer(existing)} (${existing.lecturerCode})`,
    });
  }
  return { success: true };
};

export const fetchSubjects = async () => {
  await simulateDelay(50);
  return subjectsDb.map((sub) => {
    const major = majorsDb.find((m) => m.id === sub.majorId);
    return { ...sub, majorName: major?.name || "" };
  });
};

export const createSubject = async ({ subjectCode, name, credits = 3, majorId }, actorUserId = null) => {
  await simulateDelay(70);
  const cleanCode = (subjectCode || "").trim().toUpperCase();
  const cleanName = (name || "").trim();
  if (!cleanCode || !cleanName) {
    return { success: false, message: "Mã môn học và tên môn không được để trống!" };
  }
  if (subjectsDb.some((s) => s.subjectCode.toUpperCase() === cleanCode)) {
    return { success: false, message: `Mã môn học ${cleanCode} đã tồn tại!` };
  }
  const created = {
    id: `sub_${Date.now()}`,
    subjectCode: cleanCode,
    name: cleanName,
    credits: Math.max(1, Number(credits) || 3),
    majorId: majorId || majorsDb[0]?.id || "maj1",
  };
  subjectsDb.push(created);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "CREATE_SUBJECT",
      targetType: "subject",
      targetId: created.id,
      detail: `Thêm môn học ${created.subjectCode} - ${created.name} (${created.credits} TC)`,
    });
  }
  return { success: true, subject: created };
};

export const updateSubject = async (id, { subjectCode, name, credits, majorId }, actorUserId = null) => {
  await simulateDelay(70);
  const existing = subjectsDb.find((s) => s.id === id);
  if (!existing) return { success: false, message: "Không tìm thấy môn học." };
  const cleanCode = (subjectCode ?? existing.subjectCode).trim().toUpperCase();
  const cleanName = (name ?? existing.name).trim();
  if (!cleanCode || !cleanName) {
    return { success: false, message: "Mã môn học và tên môn không được để trống!" };
  }
  if (subjectsDb.some((s) => s.id !== id && s.subjectCode.toUpperCase() === cleanCode)) {
    return { success: false, message: `Mã môn học ${cleanCode} đã tồn tại!` };
  }
  subjectsDb = subjectsDb.map((s) =>
    s.id === id
      ? {
          ...s,
          subjectCode: cleanCode,
          name: cleanName,
          credits: credits !== undefined ? Math.max(1, Number(credits) || 1) : s.credits,
          majorId: majorId ?? s.majorId,
        }
      : s
  );
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "UPDATE_SUBJECT",
      targetType: "subject",
      targetId: id,
      detail: `Cập nhật môn học ${cleanCode} - ${cleanName}`,
    });
  }
  return { success: true };
};

export const deleteSubject = async (id, actorUserId = null) => {
  await simulateDelay(70);
  const existing = subjectsDb.find((s) => s.id === id);
  if (!existing) return { success: false, message: "Không tìm thấy môn học." };
  if (
    gradesDb.some((g) => g.subjectId === id) ||
    timetablesDb.some((t) => t.subjectId === id) ||
    examsDb.some((e) => e.subjectId === id)
  ) {
    return { success: false, message: "Không thể xóa môn học đang có điểm, lịch học hoặc lịch thi liên kết!" };
  }
  subjectsDb = subjectsDb.filter((s) => s.id !== id);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "DELETE_SUBJECT",
      targetType: "subject",
      targetId: id,
      detail: `Xóa môn học ${existing.subjectCode} - ${existing.name}`,
    });
  }
  return { success: true };
};

export const fetchClasses = async () => {
  await simulateDelay(80);
  return classesDb.map((cls) => {
    const major = majorsDb.find((m) => m.id === cls.majorId);
    const advisor = lecturersDb.find((l) => l.id === cls.advisorId);
    const totalStudents = studentsDb.filter((s) => s.classId === cls.id).length;
    return {
      ...cls,
      major: major?.name || "Chưa rõ",
      majorCode: major?.code || "",
      advisor: formatLecturer(advisor),
      advisorEmail: advisor?.email || "",
      advisorPhone: advisor?.phone || "",
      totalStudents,
    };
  });
};

export const createClass = async ({ className, courseYear, majorId, advisorId = null }, actorUserId = null) => {
  await simulateDelay(80);
  const cleanName = (className || "").trim().toUpperCase();
  if (!cleanName) return { success: false, message: "Tên lớp không được để trống!" };
  if (classesDb.some((c) => c.className.toUpperCase() === cleanName)) {
    return { success: false, message: `Lớp ${cleanName} đã tồn tại!` };
  }
  const created = {
    id: `cls_${Date.now()}`,
    className: cleanName,
    courseYear: (courseYear || "K23 (2025 - 2029)").trim(),
    majorId: majorId || majorsDb[0]?.id || "maj1",
    advisorId: advisorId || null,
  };
  classesDb.push(created);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "CREATE_CLASS",
      targetType: "class",
      targetId: created.id,
      detail: `Tạo lớp sinh hoạt mới ${created.className}`,
    });
  }
  return { success: true, cls: created };
};

export const assignClassAdvisor = async (classId, advisorId, actorUserId = null) => {
  await simulateDelay(70);
  const cls = classesDb.find((c) => c.id === classId);
  if (!cls) return { success: false, message: "Không tìm thấy lớp học." };
  classesDb = classesDb.map((c) =>
    c.id === classId ? { ...c, advisorId: advisorId || null } : c
  );
  const lec = lecturersDb.find((l) => l.id === advisorId);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "ASSIGN_ADVISOR",
      targetType: "class",
      targetId: classId,
      detail: `Phân công CVHT lớp ${cls.className}: ${formatLecturer(lec)}`,
    });
  }
  return { success: true };
};

export const updateClass = async (
  classId,
  { className, courseYear, majorId, advisorId },
  actorUserId = null
) => {
  await simulateDelay(70);
  const existing = classesDb.find((c) => c.id === classId);
  if (!existing) return { success: false, message: "Không tìm thấy lớp sinh hoạt." };
  const cleanName = (className ?? existing.className).trim().toUpperCase();
  if (!cleanName) return { success: false, message: "Tên lớp không được để trống!" };
  if (classesDb.some((c) => c.id !== classId && c.className.toUpperCase() === cleanName)) {
    return { success: false, message: `Lớp ${cleanName} đã tồn tại!` };
  }
  classesDb = classesDb.map((c) =>
    c.id === classId
      ? {
          ...c,
          className: cleanName,
          courseYear: (courseYear ?? c.courseYear).trim(),
          majorId: majorId ?? c.majorId,
          advisorId: advisorId !== undefined ? advisorId : c.advisorId,
        }
      : c
  );
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "UPDATE_CLASS",
      targetType: "class",
      targetId: classId,
      detail: `Cập nhật lớp sinh hoạt ${cleanName}`,
    });
  }
  return { success: true };
};

export const deleteClass = async (classId, actorUserId = null) => {
  await simulateDelay(70);
  const existing = classesDb.find((c) => c.id === classId);
  if (!existing) return { success: false, message: "Không tìm thấy lớp sinh hoạt." };
  if (studentsDb.some((s) => s.classId === classId)) {
    return {
      success: false,
      message: `Lớp ${existing.className} đang có sinh viên theo học. Hãy chuyển lớp cho sinh viên trước khi xóa!`,
    };
  }
  classesDb = classesDb.filter((c) => c.id !== classId);
  timetablesDb = timetablesDb.filter((t) => t.classId !== classId);
  examsDb = examsDb.filter((e) => e.classId !== classId);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "DELETE_CLASS",
      targetType: "class",
      targetId: classId,
      detail: `Xóa lớp sinh hoạt ${existing.className}`,
    });
  }
  return { success: true };
};

// ================= 3. SINH VIÊN (STUDENTS CRUD) =================
export const fetchStudents = async ({ classId = null, advisorId = null } = {}) => {
  await simulateDelay();
  let rows = [...studentsDb];

  if (classId) {
    rows = rows.filter((s) => s.classId === classId);
  }
  if (advisorId) {
    const advisedClassIds = classesDb
      .filter((c) => c.advisorId === advisorId)
      .map((c) => c.id);
    rows = rows.filter((s) => advisedClassIds.includes(s.classId));
  }

  return rows.map(joinStudent);
};

export const fetchStudentById = async (id) => {
  await simulateDelay(80);
  const found = studentsDb.find((s) => s.id === id || s.studentCode === id);
  return joinStudent(found);
};

export const createStudent = async (newStudentData) => {
  await simulateDelay();
  const id = `stu_${Date.now()}`;
  const created = {
    id,
    studentCode: newStudentData.studentCode.trim().toUpperCase(),
    fullName: newStudentData.fullName.trim(),
    gender: newStudentData.gender || "Nam",
    dob: newStudentData.dob || "2004-01-01",
    email: newStudentData.email?.trim() || "",
    phone: newStudentData.phone?.trim() || "",
    address: newStudentData.address?.trim() || "",
    classId: newStudentData.classId || classesDb[0]?.id || "cls1",
    status: newStudentData.status || "active",
    avatar:
      newStudentData.avatar ||
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
  };
  studentsDb.unshift(created);

  // Khởi tạo chuẩn đầu ra mặc định cho SV mới (pending - không lưu UI icon trong DB)
  const defaultStandards = [
    { category: "english", title: "Ngoại ngữ (Tiếng Anh)", detail: "Chưa nộp chứng chỉ", status: "pending" },
    { category: "it", title: "Tin học Quốc tế", detail: "Chưa nộp chứng chỉ", status: "pending" },
    { category: "defense", title: "Giáo dục Quốc phòng - An ninh", detail: "Chưa hoàn thành", status: "pending" },
    { category: "pe", title: "Giáo dục Thể chất", detail: "Chưa hoàn thành", status: "pending" },
  ];
  defaultStandards.forEach((st, idx) => {
    graduationStandardsDb.push({ id: `gs_${Date.now()}_${idx}`, studentId: id, ...st });
  });

  // Khởi tạo học phí học kỳ hiện tại
  const currentSem = getCurrentSemester();
  if (currentSem) {
    tuitionsDb.push({
      id: `tui_${Date.now()}`,
      studentId: id,
      semesterId: currentSem.id,
      totalFee: 11500000,
      paidAmount: 0,
      status: "unpaid",
      lastRemindedAt: null,
    });
  }

  return joinStudent(created);
};

export const updateStudent = async (id, updatedData) => {
  await simulateDelay();
  studentsDb = studentsDb.map((s) =>
    s.id === id
      ? {
          ...s,
          fullName: updatedData.fullName ?? s.fullName,
          gender: updatedData.gender ?? s.gender,
          dob: updatedData.dob ?? s.dob,
          email: updatedData.email ?? s.email,
          phone: updatedData.phone ?? s.phone,
          address: updatedData.address ?? s.address,
          classId: updatedData.classId ?? s.classId,
          status: updatedData.status ?? s.status,
        }
      : s
  );
  return joinStudent(studentsDb.find((s) => s.id === id));
};

export const deleteStudent = async (id) => {
  await simulateDelay();
  // Mô phỏng ON DELETE CASCADE trên các bảng con
  studentsDb = studentsDb.filter((s) => s.id !== id);
  gradesDb = gradesDb.filter((g) => g.studentId !== id);
  graduationStandardsDb = graduationStandardsDb.filter((gs) => gs.studentId !== id);
  academicWarningsDb = academicWarningsDb.filter((w) => w.studentId !== id);
  studentRequestsDb = studentRequestsDb.filter((r) => r.studentId !== id);
  thesesDb = thesesDb.filter((t) => t.studentId !== id);
  internshipsDb = internshipsDb.filter((i) => i.studentId !== id);
  scientificResearchDb = scientificResearchDb.filter((sr) => sr.leadStudentId !== id);
  tuitionsDb = tuitionsDb.filter((t) => t.studentId !== id);
  scholarshipsDb = scholarshipsDb.filter((sc) => sc.studentId !== id);
  eventRegistrationsDb = eventRegistrationsDb.filter((er) => er.studentId !== id);
  attendancesDb = attendancesDb.filter((a) => a.studentId !== id);
  return { success: true };
};

// ================= 4. ĐIỂM HỌC PHẦN (GRADES) =================
export const addOrUpdateGrade = async ({ studentId, subjectId, semesterId, score }) => {
  await simulateDelay(100);
  const numericScore = Math.max(0, Math.min(10, Number(score)));
  const semId = semesterId || getCurrentSemester()?.id || "sem1";
  const existing = gradesDb.find(
    (g) => g.studentId === studentId && g.subjectId === subjectId && g.semesterId === semId
  );

  if (existing) {
    gradesDb = gradesDb.map((g) =>
      g.id === existing.id ? { ...g, score: numericScore } : g
    );
  } else {
    gradesDb.push({
      id: `grd_${Date.now()}`,
      studentId,
      subjectId,
      semesterId: semId,
      score: numericScore,
    });
  }

  return fetchStudentById(studentId);
};

export const deleteGrade = async (gradeId) => {
  await simulateDelay(70);
  const existing = gradesDb.find((g) => g.id === gradeId);
  if (!existing) return null;
  gradesDb = gradesDb.filter((g) => g.id !== gradeId);
  return fetchStudentById(existing.studentId);
};

export const updateGraduationStandard = async (standardId, { status, detail }) => {
  await simulateDelay(60);
  let targetStudentId = null;
  graduationStandardsDb = graduationStandardsDb.map((gs) => {
    if (gs.id !== standardId) return gs;
    targetStudentId = gs.studentId;
    return {
      ...gs,
      status: status || gs.status,
      detail: detail !== undefined ? detail.trim() : gs.detail,
    };
  });
  return targetStudentId ? fetchStudentById(targetStudentId) : null;
};

export const toggleGraduationStandard = async (standardId, detail = null) => {
  await simulateDelay(60);
  let targetStudentId = null;
  graduationStandardsDb = graduationStandardsDb.map((gs) => {
    if (gs.id !== standardId) return gs;
    targetStudentId = gs.studentId;
    const nextStatus = gs.status === "passed" ? "pending" : "passed";
    return {
      ...gs,
      status: nextStatus,
      detail:
        detail !== null
          ? detail
          : nextStatus === "passed"
          ? "Đã hoàn thành đạt chuẩn đầu ra"
          : "Chưa hoàn thành chuẩn đầu ra",
    };
  });
  return targetStudentId ? fetchStudentById(targetStudentId) : null;
};

// ================= 5. THỜI KHÓA BIỂU (TIMETABLES) =================
export const fetchTimetable = async ({
  studentId = null,
  lecturerId = null,
  classId = null,
  dayOfWeek = null,
  semesterId = null,
  date = null, // "YYYY-MM-DD" (lọc theo khoảng startDate..endDate)
} = {}) => {
  await simulateDelay(60);
  let targetClassId = classId;

  if (studentId && !targetClassId) {
    const stu = studentsDb.find((s) => s.id === studentId || s.studentCode === studentId);
    targetClassId = stu?.classId || null;
  }

  let list = [...timetablesDb];
  if (targetClassId) {
    list = list.filter((item) => item.classId === targetClassId);
  }
  if (lecturerId) {
    list = list.filter((item) => item.lecturerId === lecturerId);
  }
  if (semesterId) {
    list = list.filter((item) => item.semesterId === semesterId);
  }
  if (date) {
    list = list.filter((item) => {
      const afterStart = !item.startDate || date >= item.startDate;
      const beforeEnd = !item.endDate || date <= item.endDate;
      return afterStart && beforeEnd;
    });
  }
  if (dayOfWeek) {
    list = list.filter((item) => Number(item.dayOfWeek) === Number(dayOfWeek));
  }

  return list.map((item) => {
    const sub = subjectsDb.find((s) => s.id === item.subjectId);
    const lec = lecturersDb.find((l) => l.id === item.lecturerId);
    const cls = classesDb.find((c) => c.id === item.classId);
    const sem = semestersDb.find((s) => s.id === item.semesterId);
    return {
      ...item,
      time: `${item.startTime} - ${item.endTime}`,
      subjectCode: sub?.subjectCode || "",
      subjectName: sub?.name || "Học phần",
      lecturer: formatLecturer(lec),
      classGroup: cls?.className || "",
      semesterCode: sem?.code || "",
    };
  });
};

export const createTimetableSlot = async ({
  classId,
  subjectId,
  lecturerId,
  semesterId = null,
  dayOfWeek,
  startTime,
  endTime,
  room,
  type = "offline",
  startDate = null,
  endDate = null,
}) => {
  await simulateDelay(80);
  const sem = semestersDb.find((s) => s.id === semesterId) || getCurrentSemester();
  const hour = Number((startTime || "07:30").split(":")[0]);
  const created = {
    id: `tt_${Date.now()}`,
    classId: classId || classesDb[0]?.id,
    subjectId: subjectId || subjectsDb[0]?.id,
    lecturerId: lecturerId || lecturersDb[0]?.id,
    semesterId: sem?.id || "sem1",
    dayOfWeek: Number(dayOfWeek) || 2,
    startTime: startTime || "07:30",
    endTime: endTime || "11:00",
    session: hour < 12 ? "morning" : "afternoon",
    room: (room || "A1-101").trim(),
    type,
    startDate: startDate || sem?.startDate || "2026-09-01",
    endDate: endDate || sem?.endDate || "2026-12-31",
  };
  timetablesDb.push(created);
  return { success: true, slot: created };
};

export const updateTimetableSlot = async (
  slotId,
  { classId, subjectId, lecturerId, semesterId, dayOfWeek, startTime, endTime, room, type }
) => {
  await simulateDelay(70);
  const existing = timetablesDb.find((t) => t.id === slotId);
  if (!existing) return { success: false, message: "Không tìm thấy buổi học." };
  const sem = semestersDb.find((s) => s.id === (semesterId || existing.semesterId)) || getCurrentSemester();
  const st = startTime || existing.startTime;
  const hour = Number(st.split(":")[0]);
  timetablesDb = timetablesDb.map((t) =>
    t.id === slotId
      ? {
          ...t,
          classId: classId ?? t.classId,
          subjectId: subjectId ?? t.subjectId,
          lecturerId: lecturerId ?? t.lecturerId,
          semesterId: sem?.id || t.semesterId,
          dayOfWeek: dayOfWeek !== undefined ? Number(dayOfWeek) : t.dayOfWeek,
          startTime: st,
          endTime: endTime || t.endTime,
          session: hour < 12 ? "morning" : "afternoon",
          room: room !== undefined ? room.trim() : t.room,
          type: type || t.type,
          startDate: sem?.startDate || t.startDate,
          endDate: sem?.endDate || t.endDate,
        }
      : t
  );
  return { success: true };
};

export const deleteTimetableSlot = async (slotId) => {
  await simulateDelay(70);
  timetablesDb = timetablesDb.filter((t) => t.id !== slotId);
  attendancesDb = attendancesDb.filter((a) => a.timetableId !== slotId);
  return { success: true };
};

// ================= 6. KHÓA LUẬN, THỰC TẬP, NCKH =================
export const fetchTheses = async ({ mentorId = null, studentId = null } = {}) => {
  await simulateDelay(100);
  let list = [...thesesDb];
  if (mentorId) list = list.filter((t) => t.mentorId === mentorId);
  if (studentId) list = list.filter((t) => t.studentId === studentId);

  return list.map((t) => {
    const stu = studentsDb.find((s) => s.id === t.studentId);
    const mentor = lecturersDb.find((l) => l.id === t.mentorId);
    return {
      ...t,
      studentName: stu?.fullName || "Không rõ",
      studentCode: stu?.studentCode || "",
      mentor: formatLecturer(mentor),
    };
  });
};

export const createThesis = async ({
  studentId,
  mentorId,
  semesterId = null,
  title,
  defenseDate = "2026-12-28",
  councilRoom = "A3-204",
}) => {
  await simulateDelay(80);
  const sem = semestersDb.find((s) => s.id === semesterId) || getCurrentSemester();
  const created = {
    id: `tp_${Date.now()}`,
    studentId,
    mentorId,
    semesterId: sem?.id || "sem1",
    title: title.trim(),
    status: "in_progress",
    defenseDate,
    councilRoom: councilRoom.trim() || "A3-204",
    score: null,
  };
  thesesDb.unshift(created);
  return { success: true, thesis: created };
};

export const gradeThesis = async (thesisId, score) => {
  await simulateDelay(80);
  const numeric = Math.max(0, Math.min(10, Number(score)));
  thesesDb = thesesDb.map((t) =>
    t.id === thesisId ? { ...t, score: numeric, status: "defended" } : t
  );
  return { success: true };
};

export const updateThesis = async (
  thesisId,
  { studentId, mentorId, title, defenseDate, councilRoom, status }
) => {
  await simulateDelay(70);
  thesesDb = thesesDb.map((t) =>
    t.id === thesisId
      ? {
          ...t,
          studentId: studentId ?? t.studentId,
          mentorId: mentorId ?? t.mentorId,
          title: title !== undefined ? title.trim() : t.title,
          defenseDate: defenseDate ?? t.defenseDate,
          councilRoom: councilRoom !== undefined ? councilRoom.trim() : t.councilRoom,
          status: status ?? t.status,
        }
      : t
  );
  return { success: true };
};

export const deleteThesis = async (thesisId) => {
  await simulateDelay(70);
  thesesDb = thesesDb.filter((t) => t.id !== thesisId);
  return { success: true };
};

export const fetchInternships = async ({ supervisorId = null, studentId = null } = {}) => {
  await simulateDelay(100);
  let list = [...internshipsDb];
  if (supervisorId) list = list.filter((i) => i.supervisorId === supervisorId);
  if (studentId) list = list.filter((i) => i.studentId === studentId);

  return list.map((i) => {
    const stu = studentsDb.find((s) => s.id === i.studentId);
    const sup = lecturersDb.find((l) => l.id === i.supervisorId);
    return {
      ...i,
      studentName: stu?.fullName || "Không rõ",
      studentCode: stu?.studentCode || "",
      facultySupervisor: formatLecturer(sup),
    };
  });
};

export const createInternship = async ({
  studentId,
  supervisorId,
  semesterId = null,
  company,
  position,
  companyMentor,
}) => {
  await simulateDelay(80);
  const sem = semestersDb.find((s) => s.id === semesterId) || getCurrentSemester();
  const created = {
    id: `in_${Date.now()}`,
    studentId,
    supervisorId,
    semesterId: sem?.id || "sem1",
    company: company.trim(),
    position: position.trim(),
    companyMentor: (companyMentor || "Đang cập nhật").trim(),
    status: "ongoing",
    midtermScore: null,
    finalScore: null,
  };
  internshipsDb.unshift(created);
  return { success: true, internship: created };
};

export const updateInternshipScores = async (internshipId, { midtermScore, finalScore }) => {
  await simulateDelay(80);
  const mid = midtermScore !== "" && midtermScore != null ? Math.max(0, Math.min(10, Number(midtermScore))) : null;
  const fin = finalScore !== "" && finalScore != null ? Math.max(0, Math.min(10, Number(finalScore))) : null;
  internshipsDb = internshipsDb.map((i) =>
    i.id === internshipId
      ? {
          ...i,
          midtermScore: mid,
          finalScore: fin,
          status: fin !== null ? "completed" : "ongoing",
        }
      : i
  );
  return { success: true };
};

export const updateInternship = async (
  internshipId,
  { studentId, supervisorId, company, position, companyMentor }
) => {
  await simulateDelay(70);
  internshipsDb = internshipsDb.map((i) =>
    i.id === internshipId
      ? {
          ...i,
          studentId: studentId ?? i.studentId,
          supervisorId: supervisorId ?? i.supervisorId,
          company: company !== undefined ? company.trim() : i.company,
          position: position !== undefined ? position.trim() : i.position,
          companyMentor: companyMentor !== undefined ? companyMentor.trim() : i.companyMentor,
        }
      : i
  );
  return { success: true };
};

export const deleteInternship = async (internshipId) => {
  await simulateDelay(70);
  internshipsDb = internshipsDb.filter((i) => i.id !== internshipId);
  return { success: true };
};

export const fetchResearch = async ({ mentorId = null, studentId = null } = {}) => {
  await simulateDelay(100);
  let list = [...scientificResearchDb];
  if (mentorId) list = list.filter((r) => r.mentorId === mentorId);
  if (studentId) list = list.filter((r) => r.leadStudentId === studentId);

  return list.map((r) => {
    const stu = studentsDb.find((s) => s.id === r.leadStudentId);
    const mentor = lecturersDb.find((l) => l.id === r.mentorId);
    return {
      ...r,
      leadStudent: stu?.fullName || "Không rõ",
      studentCode: stu?.studentCode || "",
      mentor: formatLecturer(mentor),
    };
  });
};

export const createResearch = async ({ leadStudentId, mentorId, title, award = "Chưa nghiệm thu" }) => {
  await simulateDelay(80);
  const created = {
    id: `sr_${Date.now()}`,
    leadStudentId,
    mentorId,
    title: title.trim(),
    award: (award || "Chưa nghiệm thu").trim(),
    status: "reviewing",
  };
  scientificResearchDb.unshift(created);
  return { success: true, research: created };
};

export const updateResearchStatus = async (researchId, { status, award }) => {
  await simulateDelay(80);
  scientificResearchDb = scientificResearchDb.map((r) =>
    r.id === researchId
      ? {
          ...r,
          status: status || r.status,
          award: award !== undefined ? award.trim() : r.award,
        }
      : r
  );
  return { success: true };
};

export const updateResearch = async (
  researchId,
  { leadStudentId, mentorId, title, award, status }
) => {
  await simulateDelay(70);
  scientificResearchDb = scientificResearchDb.map((r) =>
    r.id === researchId
      ? {
          ...r,
          leadStudentId: leadStudentId ?? r.leadStudentId,
          mentorId: mentorId ?? r.mentorId,
          title: title !== undefined ? title.trim() : r.title,
          award: award !== undefined ? award.trim() : r.award,
          status: status ?? r.status,
        }
      : r
  );
  return { success: true };
};

export const deleteResearch = async (researchId) => {
  await simulateDelay(70);
  scientificResearchDb = scientificResearchDb.filter((r) => r.id !== researchId);
  return { success: true };
};

// ================= 7. CẢNH BÁO HỌC VỤ =================
export const fetchWarnings = async ({
  advisorId = null,
  semesterId = null,
  studentId = null,
} = {}) => {
  await simulateDelay(100);
  let list = [...academicWarningsDb];
  if (semesterId && semesterId !== "all") list = list.filter((w) => w.semesterId === semesterId);
  if (studentId) list = list.filter((w) => w.studentId === studentId);

  const joined = list.map((w) => {
    const stu = studentsDb.find((s) => s.id === w.studentId);
    const cls = classesDb.find((c) => c.id === stu?.classId);
    const sem = semestersDb.find((s) => s.id === w.semesterId);
    return {
      ...w,
      fullName: stu?.fullName || "Không rõ",
      studentCode: stu?.studentCode || "",
      className: cls?.className || "",
      semesterCode: sem?.code || "",
      advisorId: cls?.advisorId || null,
    };
  });

  return advisorId ? joined.filter((w) => w.advisorId === advisorId) : joined;
};

export const markWarningNotified = async (warningId, senderUserId = "usr1") => {
  await simulateDelay(80);
  const now = new Date().toISOString().slice(0, 10);
  const target = academicWarningsDb.find((w) => w.id === warningId);
  academicWarningsDb = academicWarningsDb.map((w) =>
    w.id === warningId ? { ...w, notifiedAt: now } : w
  );
  if (target) {
    const stuUser = usersDb.find((u) => u.studentId === target.studentId);
    if (stuUser) {
      notificationsDb.unshift({
        id: `ntf_${Date.now()}`,
        recipientUserId: stuUser.id,
        senderUserId,
        type: "academic_warning",
        title: `Thông báo cảnh báo học vụ mức ${target.warningLevel}`,
        body: `Lý do: ${target.reason}. GPA: ${target.cumulativeGpa}, nợ ${target.debtCredits} tín chỉ. Vui lòng liên hệ CVHT.`,
        isRead: false,
        createdAt: new Date().toISOString().slice(0, 19),
      });
    }
  }
  return { success: true, notifiedAt: now };
};

export const createWarning = async ({ studentId, semesterId = null, warningLevel = 1, reason }) => {
  await simulateDelay(80);
  const sem = semestersDb.find((s) => s.id === semesterId) || getCurrentSemester();
  const stu = joinStudent(studentsDb.find((s) => s.id === studentId));
  const debtCredits = (stu?.grades || [])
    .filter((g) => Number(g.score) < 5)
    .reduce((sum, g) => sum + (Number(g.credits) || 0), 0);

  const created = {
    id: `w_${Date.now()}`,
    studentId,
    semesterId: sem?.id || "sem1",
    warningLevel: Number(warningLevel) || 1,
    cumulativeGpa: stu?.gpa4 || 0,
    debtCredits,
    reason: reason.trim(),
    notifiedAt: null,
  };
  academicWarningsDb.unshift(created);
  return { success: true, warning: created };
};

export const updateWarning = async (warningId, { warningLevel, reason, semesterId }) => {
  await simulateDelay(70);
  academicWarningsDb = academicWarningsDb.map((w) =>
    w.id === warningId
      ? {
          ...w,
          warningLevel: warningLevel !== undefined ? Number(warningLevel) : w.warningLevel,
          reason: reason !== undefined ? reason.trim() : w.reason,
          semesterId: semesterId || w.semesterId,
        }
      : w
  );
  return { success: true };
};

export const deleteWarning = async (warningId) => {
  await simulateDelay(70);
  academicWarningsDb = academicWarningsDb.filter((w) => w.id !== warningId);
  return { success: true };
};

export const scanLowGpaWarnings = async (semesterId = null) => {
  await simulateDelay(100);
  const sem = semestersDb.find((s) => s.id === semesterId) || getCurrentSemester();
  const semId = sem?.id || "sem1";
  let added = 0;

  studentsDb.forEach((s) => {
    const alreadyWarned = academicWarningsDb.some(
      (w) => w.studentId === s.id && w.semesterId === semId
    );
    if (alreadyWarned) return;
    const joined = joinStudent(s);
    if (joined.totalCredits > 0 && joined.gpa4 < 2.0) {
      const debtCredits = joined.grades
        .filter((g) => Number(g.score) < 5)
        .reduce((sum, g) => sum + (Number(g.credits) || 0), 0);
      academicWarningsDb.unshift({
        id: `w_${Date.now()}_${s.id}`,
        studentId: s.id,
        semesterId: semId,
        warningLevel: joined.gpa4 < 1.5 ? 2 : 1,
        cumulativeGpa: joined.gpa4,
        debtCredits,
        reason: `Rà soát tự động: GPA hệ 4 (${joined.gpa4}) dưới ngưỡng 2.0`,
        notifiedAt: null,
      });
      added += 1;
    }
  });

  return { success: true, added };
};

// ================= 8. ĐƠN TỪ HỌC VỤ =================
export const fetchRequests = async ({ studentId = null } = {}) => {
  await simulateDelay(100);
  let list = [...studentRequestsDb];
  if (studentId) list = list.filter((r) => r.studentId === studentId);

  return list.map((r) => {
    const stu = studentsDb.find((s) => s.id === r.studentId);
    const reviewer = r.reviewerId ? lecturersDb.find((l) => l.id === r.reviewerId) : null;
    const reviewerUser = r.reviewerUserId ? usersDb.find((u) => u.id === r.reviewerUserId) : null;
    const reviewerName = reviewer
      ? formatLecturer(reviewer)
      : reviewerUser
      ? resolveUserDisplay(reviewerUser).name
      : null;
    return {
      ...r,
      studentName: stu?.fullName || "Không rõ",
      studentCode: stu?.studentCode || "",
      reviewerName,
    };
  });
};

export const createStudentRequest = async ({ studentId, type, reason }) => {
  await simulateDelay(100);
  const created = {
    id: `rq_${Date.now()}`,
    studentId,
    type,
    reason: reason.trim(),
    submittedDate: new Date().toISOString().slice(0, 10),
    status: "pending",
    reviewerId: null,
    reviewerUserId: null,
  };
  studentRequestsDb.unshift(created);
  return created;
};

export const cancelStudentRequest = async (requestId, studentId) => {
  await simulateDelay(70);
  const target = studentRequestsDb.find((r) => r.id === requestId);
  if (!target) return { success: false, message: "Không tìm thấy đơn từ." };
  if (studentId && target.studentId !== studentId) {
    return { success: false, message: "Bạn không thể hủy đơn của sinh viên khác." };
  }
  if (target.status !== "pending") {
    return { success: false, message: "Chỉ có thể hủy đơn đang chờ duyệt!" };
  }
  studentRequestsDb = studentRequestsDb.filter((r) => r.id !== requestId);
  return { success: true };
};

export const reviewStudentRequest = async (
  requestId,
  status,
  reviewerId = null,
  senderUserId = "usr1"
) => {
  await simulateDelay(100);
  const target = studentRequestsDb.find((r) => r.id === requestId);
  studentRequestsDb = studentRequestsDb.map((r) =>
    r.id === requestId
      ? { ...r, status, reviewerId: reviewerId || null, reviewerUserId: senderUserId || null }
      : r
  );
  if (target) {
    const stuUser = usersDb.find((u) => u.studentId === target.studentId);
    if (stuUser) {
      notificationsDb.unshift({
        id: `ntf_${Date.now()}`,
        recipientUserId: stuUser.id,
        senderUserId,
        type: "request",
        title: `${target.type}: ${status === "approved" ? "Đã được duyệt" : "Bị từ chối"}`,
        body: `Đơn "${target.type}" nộp ngày ${target.submittedDate} đã được cập nhật trạng thái: ${status === "approved" ? "Chấp thuận" : "Từ chối"}.`,
        isRead: false,
        createdAt: new Date().toISOString().slice(0, 19),
      });
    }
  }
  return { success: true };
};

// ================= 9. HỌC PHÍ & HỌC BỔNG =================
export const fetchFinance = async ({ semesterId = null, studentId = null } = {}) => {
  await simulateDelay(100);
  const targetSemId =
    semesterId === "all" ? null : semesterId || getCurrentSemester()?.id || "sem1";
  let list = targetSemId
    ? tuitionsDb.filter((t) => t.semesterId === targetSemId)
    : [...tuitionsDb];
  if (studentId) list = list.filter((t) => t.studentId === studentId);

  return list.map((t) => {
    const stu = studentsDb.find((s) => s.id === t.studentId);
    const cls = classesDb.find((c) => c.id === stu?.classId);
    const sem = semestersDb.find((s) => s.id === t.semesterId);
    const sch = scholarshipsDb.find(
      (sc) => sc.studentId === t.studentId && sc.semesterId === t.semesterId
    );
    return {
      id: t.id,
      studentId: t.studentId,
      semesterId: t.semesterId,
      semesterCode: sem?.code || "",
      studentName: stu?.fullName || "Không rõ",
      studentCode: stu?.studentCode || "",
      className: cls?.className || "",
      tuitionStatus: t.status,
      totalFee: t.totalFee,
      paidAmount: t.paidAmount,
      tuitionDebt: Math.max(0, t.totalFee - t.paidAmount),
      lastRemindedAt: t.lastRemindedAt,
      scholarshipId: sch?.id || null,
      scholarship: sch?.name || null,
      scholarshipAmount: sch?.amount || 0,
    };
  });
};

export const createTuition = async ({ studentId, semesterId = null, totalFee = 11500000 }) => {
  await simulateDelay(70);
  const sem = semestersDb.find((s) => s.id === semesterId) || getCurrentSemester();
  const semId = sem?.id || "sem1";
  const existing = tuitionsDb.find(
    (t) => t.studentId === studentId && t.semesterId === semId
  );
  if (existing) {
    return { success: false, message: "Sinh viên này đã có phiếu học phí trong học kỳ đã chọn!" };
  }
  const fee = Math.max(0, Number(totalFee) || 0);
  const created = {
    id: `tui_${Date.now()}`,
    studentId,
    semesterId: semId,
    totalFee: fee,
    paidAmount: 0,
    status: fee === 0 ? "paid" : "unpaid",
    lastRemindedAt: null,
  };
  tuitionsDb.unshift(created);
  return { success: true, tuition: created };
};

export const recordTuitionPayment = async (tuitionId, amount, senderUserId = "usr1") => {
  await simulateDelay(80);
  const target = tuitionsDb.find((t) => t.id === tuitionId);
  if (!target) return { success: false, message: "Không tìm thấy phiếu học phí." };
  const addAmount = Number(amount);
  if (Number.isNaN(addAmount) || addAmount <= 0) {
    return { success: false, message: "Số tiền thanh toán phải lớn hơn 0." };
  }
  const nextPaid = Math.min(target.totalFee, target.paidAmount + addAmount);
  const nextStatus = nextPaid >= target.totalFee ? "paid" : "unpaid";
  tuitionsDb = tuitionsDb.map((t) =>
    t.id === tuitionId ? { ...t, paidAmount: nextPaid, status: nextStatus } : t
  );
  const stuUser = usersDb.find((u) => u.studentId === target.studentId);
  if (stuUser) {
    const remaining = Math.max(0, target.totalFee - nextPaid);
    notificationsDb.unshift({
      id: `ntf_${Date.now()}`,
      recipientUserId: stuUser.id,
      senderUserId,
      type: "tuition",
      title:
        nextStatus === "paid"
          ? "Xác nhận hoàn thành học phí học kỳ"
          : "Ghi nhận thanh toán một phần học phí",
      body:
        nextStatus === "paid"
          ? `Hệ thống đã ghi nhận bạn hoàn thành đầy đủ học phí (${target.totalFee.toLocaleString("vi-VN")} đ).`
          : `Đã ghi nhận thanh toán ${addAmount.toLocaleString("vi-VN")} đ. Số dư còn nợ: ${remaining.toLocaleString("vi-VN")} đ.`,
      isRead: false,
      createdAt: new Date().toISOString().slice(0, 19),
    });
  }
  return { success: true, paidAmount: nextPaid, status: nextStatus };
};

export const revokeScholarship = async (scholarshipId, actorUserId = null) => {
  await simulateDelay(70);
  const existing = scholarshipsDb.find((sc) => sc.id === scholarshipId);
  if (!existing) return { success: false, message: "Không tìm thấy học bổng." };
  scholarshipsDb = scholarshipsDb.filter((sc) => sc.id !== scholarshipId);
  if (actorUserId) {
    appendAuditLog({
      actorUserId,
      action: "REVOKE_SCHOLARSHIP",
      targetType: "scholarship",
      targetId: scholarshipId,
      detail: `Thu hồi học bổng "${existing.name}"`,
    });
  }
  return { success: true };
};

export const markTuitionReminded = async (tuitionId, senderUserId = "usr1") => {
  await simulateDelay(80);
  const now = new Date().toISOString().slice(0, 10);
  const target = tuitionsDb.find((t) => t.id === tuitionId);
  tuitionsDb = tuitionsDb.map((t) =>
    t.id === tuitionId ? { ...t, lastRemindedAt: now } : t
  );
  if (target) {
    const stuUser = usersDb.find((u) => u.studentId === target.studentId);
    const debt = Math.max(0, target.totalFee - target.paidAmount);
    if (stuUser) {
      notificationsDb.unshift({
        id: `ntf_${Date.now()}`,
        recipientUserId: stuUser.id,
        senderUserId,
        type: "tuition",
        title: "Nhắc nhở hoàn thành học phí học kỳ",
        body: `Bạn còn số dư học phí chưa thanh toán là ${debt.toLocaleString("vi-VN")} đ. Vui lòng hoàn thành trước kỳ thi cuối kỳ.`,
        isRead: false,
        createdAt: new Date().toISOString().slice(0, 19),
      });
    }
  }
  return { success: true, lastRemindedAt: now };
};

export const confirmTuitionPaid = async (tuitionId, senderUserId = "usr1") => {
  await simulateDelay(80);
  const target = tuitionsDb.find((t) => t.id === tuitionId);
  if (!target) return { success: false, message: "Không tìm thấy phiếu học phí." };

  tuitionsDb = tuitionsDb.map((t) =>
    t.id === tuitionId ? { ...t, paidAmount: t.totalFee, status: "paid" } : t
  );
  const stuUser = usersDb.find((u) => u.studentId === target.studentId);
  if (stuUser) {
    notificationsDb.unshift({
      id: `ntf_${Date.now()}`,
      recipientUserId: stuUser.id,
      senderUserId,
      type: "tuition",
      title: "Xác nhận hoàn thành học phí học kỳ",
      body: `Hệ thống đã ghi nhận bạn hoàn thành đầy đủ học phí (${target.totalFee.toLocaleString("vi-VN")} đ).`,
      isRead: false,
      createdAt: new Date().toISOString().slice(0, 19),
    });
  }
  return { success: true };
};

export const grantScholarship = async (
  { studentId, semesterId = null, name, amount = 0 },
  senderUserId = "usr1"
) => {
  await simulateDelay(80);
  const sem = semestersDb.find((s) => s.id === semesterId) || getCurrentSemester();
  const semId = sem?.id || "sem1";
  const existing = scholarshipsDb.find(
    (sc) => sc.studentId === studentId && sc.semesterId === semId
  );
  if (existing) {
    scholarshipsDb = scholarshipsDb.map((sc) =>
      sc.id === existing.id
        ? { ...sc, name: name.trim(), amount: Number(amount) || 0 }
        : sc
    );
  } else {
    scholarshipsDb.push({
      id: `sch_${Date.now()}`,
      studentId,
      semesterId: semId,
      name: name.trim(),
      amount: Number(amount) || 0,
    });
  }
  const stuUser = usersDb.find((u) => u.studentId === studentId);
  if (stuUser) {
    notificationsDb.unshift({
      id: `ntf_${Date.now()}`,
      recipientUserId: stuUser.id,
      senderUserId,
      type: "general",
      title: "Chúc mừng bạn nhận học bổng học kỳ!",
      body: `Khoa CNTT chúc mừng bạn đạt: ${name.trim()}.`,
      isRead: false,
      createdAt: new Date().toISOString().slice(0, 19),
    });
  }
  return { success: true };
};

// ================= 10. SỰ KIỆN & ĐIỂM RÈN LUYỆN =================
export const fetchEvents = async ({ studentId = null, semesterId = null } = {}) => {
  await simulateDelay(100);
  let list = [...eventsDb];
  if (semesterId) list = list.filter((e) => e.semesterId === semesterId);

  return list.map((ev) => {
    const regs = eventRegistrationsDb.filter((r) => r.eventId === ev.id);
    const myReg = studentId ? regs.find((r) => r.studentId === studentId) : null;
    return {
      ...ev,
      date: (ev.startAt || "").replace("T", " ").slice(0, 16),
      registeredCount: regs.length,
      checkedInCount: regs.filter((r) => r.checkedIn).length,
      isRegistered: Boolean(myReg),
      checkedIn: Boolean(myReg?.checkedIn),
    };
  });
};

export const toggleEventRegistration = async (eventId, studentId) => {
  await simulateDelay(80);
  const existing = eventRegistrationsDb.find(
    (r) => r.eventId === eventId && r.studentId === studentId
  );
  if (existing) {
    if (existing.checkedIn) {
      return { success: false, message: "Bạn đã điểm danh sự kiện này, không thể hủy đăng ký." };
    }
    eventRegistrationsDb = eventRegistrationsDb.filter((r) => r.id !== existing.id);
    return { success: true, isRegistered: false };
  }
  eventRegistrationsDb.push({
    id: `er_${Date.now()}`,
    eventId,
    studentId,
    checkedIn: false,
    checkedInAt: null,
  });
  return { success: true, isRegistered: true };
};

export const checkInEvent = async (eventId, studentId) => {
  await simulateDelay(80);
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  const existing = eventRegistrationsDb.find(
    (r) => r.eventId === eventId && r.studentId === studentId
  );
  if (existing) {
    eventRegistrationsDb = eventRegistrationsDb.map((r) =>
      r.id === existing.id ? { ...r, checkedIn: true, checkedInAt: now } : r
    );
  } else {
    eventRegistrationsDb.push({
      id: `er_${Date.now()}`,
      eventId,
      studentId,
      checkedIn: true,
      checkedInAt: now,
    });
  }
  return { success: true, checkedInAt: now };
};

export const createEvent = async (
  { semesterId = null, title, speaker, startAt, location, points = 5 },
  senderUserId = "usr1"
) => {
  await simulateDelay(80);
  const sem = semestersDb.find((s) => s.id === semesterId) || getCurrentSemester();
  const created = {
    id: `ev_${Date.now()}`,
    semesterId: sem?.id || "sem1",
    title: title.trim(),
    speaker: (speaker || "Khoa CNTT").trim(),
    startAt: startAt || "2026-12-26T08:30:00",
    location: (location || "Hội trường A").trim(),
    points: Number(points) || 5,
  };
  eventsDb.unshift(created);
  notificationsDb.unshift({
    id: `ntf_${Date.now()}`,
    recipientUserId: null,
    senderUserId,
    type: "general",
    title: `Sự kiện mới (+${created.points} ĐRL): ${created.title}`,
    body: `Thời gian: ${created.startAt.replace("T", " ").slice(0, 16)} • Địa điểm: ${created.location}. Đăng ký ngay tại mục Sự Kiện!`,
    isRead: false,
    createdAt: new Date().toISOString().slice(0, 19),
  });
  return { success: true, event: created };
};

export const updateEvent = async (
  eventId,
  { title, speaker, startAt, location, points }
) => {
  await simulateDelay(70);
  eventsDb = eventsDb.map((e) =>
    e.id === eventId
      ? {
          ...e,
          title: title !== undefined ? title.trim() : e.title,
          speaker: speaker !== undefined ? speaker.trim() : e.speaker,
          startAt: startAt || e.startAt,
          location: location !== undefined ? location.trim() : e.location,
          points: points !== undefined ? Number(points) || 0 : e.points,
        }
      : e
  );
  return { success: true };
};

export const deleteEvent = async (eventId) => {
  await simulateDelay(70);
  eventsDb = eventsDb.filter((e) => e.id !== eventId);
  eventRegistrationsDb = eventRegistrationsDb.filter((r) => r.eventId !== eventId);
  return { success: true };
};

export const fetchEventParticipants = async (eventId) => {
  await simulateDelay(60);
  const regs = eventRegistrationsDb.filter((r) => r.eventId === eventId);
  return regs.map((r) => {
    const stu = studentsDb.find((s) => s.id === r.studentId);
    const cls = classesDb.find((c) => c.id === stu?.classId);
    return {
      ...r,
      studentCode: stu?.studentCode || "",
      fullName: stu?.fullName || "Không rõ",
      className: cls?.className || "",
    };
  });
};

// ================= 11. PHÂN TÍCH & BÁO CÁO (TỔNG HỢP ĐỘNG THEO HỌC KỲ HOẶC KHOẢNG NGÀY) =================
export const fetchAnalyticsData = async (params = "sem1") => {
  await simulateDelay(100);
  const options =
    typeof params === "string"
      ? { semesterId: params, startDate: null, endDate: null }
      : params || {};

  const { semesterId = null, startDate = null, endDate = null } = options;

  // Xác định các học kỳ nằm trong khoảng thời gian báo cáo
  let matchedSemesterIds = [];
  let rangeStart = startDate;
  let rangeEnd = endDate;
  let periodLabel = "";

  if (startDate && endDate) {
    matchedSemesterIds = semestersDb
      .filter((sem) => sem.startDate <= endDate && sem.endDate >= startDate)
      .map((sem) => sem.id);
    periodLabel = `${startDate} → ${endDate}`;
  } else {
    const targetSem = semestersDb.find((s) => s.id === semesterId) || getCurrentSemester();
    matchedSemesterIds = targetSem ? [targetSem.id] : [];
    rangeStart = targetSem?.startDate || "2026-01-01";
    rangeEnd = targetSem?.endDate || "2026-12-31";
    periodLabel = targetSem ? `${targetSem.code} (${targetSem.startDate} → ${targetSem.endDate})` : "";
  }

  const joinedStudents = studentsDb.map(joinStudent);
  const totalStudents = joinedStudents.length;

  // 1. Phân phối GPA hệ 4 (lọc điểm theo các học kỳ trong khoảng thời gian; nếu không có điểm kỳ đó fallback GPA tích lũy)
  const gpaBuckets = [
    { label: "Xuất sắc (GPA ≥ 3.6)", count: 0, color: "bg-indigo-600" },
    { label: "Giỏi (3.2 - 3.59)", count: 0, color: "bg-blue-500" },
    { label: "Khá (2.5 - 3.19)", count: 0, color: "bg-emerald-500" },
    { label: "Trung bình (2.0 - 2.49)", count: 0, color: "bg-amber-500" },
    { label: "Yếu / Kém (< 2.0)", count: 0, color: "bg-rose-500" },
  ];

  joinedStudents.forEach((s) => {
    const periodGrades =
      matchedSemesterIds.length > 0
        ? s.grades.filter((g) => matchedSemesterIds.includes(g.semesterId))
        : [];
    const targetGrades = periodGrades.length > 0 ? periodGrades : s.grades;
    const credits = targetGrades.reduce((sum, g) => sum + (Number(g.credits) || 0), 0);
    const weighted = targetGrades.reduce(
      (sum, g) => sum + (Number(g.score) || 0) * (Number(g.credits) || 0),
      0
    );
    const gpa4 = credits > 0 ? ((weighted / credits) / 10) * 4 : 0;

    if (gpa4 >= 3.6) gpaBuckets[0].count += 1;
    else if (gpa4 >= 3.2) gpaBuckets[1].count += 1;
    else if (gpa4 >= 2.5) gpaBuckets[2].count += 1;
    else if (gpa4 >= 2.0) gpaBuckets[3].count += 1;
    else gpaBuckets[4].count += 1;
  });

  const gpaBreakdown = gpaBuckets.map((b) => ({
    ...b,
    percentage: totalStudents > 0 ? Math.round((b.count / totalStudents) * 100) : 0,
  }));

  // 2. Phân phối ĐRL (lọc sự kiện diễn ra trong khoảng [rangeStart, rangeEnd])
  const drlBuckets = [
    { label: "Xuất sắc (≥ 90 đ)", count: 0, color: "bg-indigo-500" },
    { label: "Tốt (80 - 89 đ)", count: 0, color: "bg-emerald-500" },
    { label: "Khá (65 - 79 đ)", count: 0, color: "bg-amber-500" },
    { label: "Trung bình / Yếu (< 65 đ)", count: 0, color: "bg-rose-500" },
  ];

  joinedStudents.forEach((s) => {
    const bonusInPeriod = eventRegistrationsDb
      .filter((reg) => reg.studentId === s.id && reg.checkedIn)
      .reduce((sum, reg) => {
        const ev = eventsDb.find((e) => e.id === reg.eventId);
        if (!ev) return sum;
        const evDate = (ev.startAt || "").slice(0, 10);
        if (rangeStart && evDate < rangeStart) return sum;
        if (rangeEnd && evDate > rangeEnd) return sum;
        return sum + (Number(ev.points) || 0);
      }, 0);
    const drl = Math.min(100, 70 + bonusInPeriod);

    if (drl >= 90) drlBuckets[0].count += 1;
    else if (drl >= 80) drlBuckets[1].count += 1;
    else if (drl >= 65) drlBuckets[2].count += 1;
    else drlBuckets[3].count += 1;
  });

  const drlBreakdown = drlBuckets.map((b) => ({
    ...b,
    percentage: totalStudents > 0 ? Math.round((b.count / totalStudents) * 100) : 0,
  }));

  // 3. Học phí trong các học kỳ thuộc khoảng thời gian
  const semTuitions = tuitionsDb.filter((t) => matchedSemesterIds.includes(t.semesterId));
  const totalFee = semTuitions.reduce((sum, t) => sum + t.totalFee, 0);
  const totalPaid = semTuitions.reduce((sum, t) => sum + t.paidAmount, 0);
  const totalDebt = Math.max(0, totalFee - totalPaid);
  const paidRate = totalFee > 0 ? ((totalPaid / totalFee) * 100).toFixed(1) : "0.0";

  // 4. Chuyên cần (từ bảng attendances lọc đúng theo sessionDate trong khoảng thời gian)
  const periodAttendances = attendancesDb.filter((a) => {
    if (rangeStart && a.sessionDate < rangeStart) return false;
    if (rangeEnd && a.sessionDate > rangeEnd) return false;
    return true;
  });
  const totalAtt = periodAttendances.length;
  const presentOrLate = periodAttendances.filter(
    (a) => a.status === "present" || a.status === "late"
  ).length;
  const attendanceRate = totalAtt > 0 ? `${Math.round((presentOrLate / totalAtt) * 100)}%` : "Chưa có";

  // 5. Cảnh báo, OJT & Sự kiện trong khoảng thời gian
  const warningsCount = academicWarningsDb.filter((w) =>
    matchedSemesterIds.includes(w.semesterId)
  ).length;
  const internshipStudents = internshipsDb.filter((i) =>
    matchedSemesterIds.includes(i.semesterId)
  ).length;
  const internshipRate =
    totalStudents > 0 ? `${Math.round((internshipStudents / totalStudents) * 100)}%` : "0%";
  const activeCount = joinedStudents.filter((s) => s.status === "active").length;
  const activeRate =
    totalStudents > 0 ? `${((activeCount / totalStudents) * 100).toFixed(1)}%` : "0%";

  // 6. Khảo sát việc làm cựu sinh viên (từ bảng alumni_surveys)
  const matchedSurvey =
    alumniSurveysDb.find((sv) => matchedSemesterIds.includes(sv.semesterId)) ||
    alumniSurveysDb[0] || {
      rightField: 0,
      otherField: 0,
      postGrad: 0,
      sampleSize: 0,
      surveyYear: new Date().getFullYear(),
    };

  return {
    periodLabel,
    rangeStart,
    rangeEnd,
    kpis: {
      totalStudents: String(totalStudents),
      totalClasses: classesDb.length,
      activeRate,
      warningsCount: `${warningsCount} SV`,
      internshipRate,
      internshipDetail: `${internshipStudents}/${totalStudents} SV đang/đã OJT`,
      attendanceRate,
      attendanceDetail: `${presentOrLate}/${totalAtt} lượt có mặt/trễ`,
    },
    gpaBreakdown,
    drlBreakdown,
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
  };
};

// ================= 12. HỘP THƯ THÔNG BÁO (NOTIFICATIONS) =================
export const fetchNotifications = async (userId) => {
  await simulateDelay(70);
  const list = notificationsDb
    .filter((n) => n.recipientUserId === null || n.recipientUserId === userId)
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .map((n) => {
      const sender = usersDb.find((u) => u.id === n.senderUserId);
      const senderProfile = resolveUserDisplay(sender);
      return {
        ...n,
        senderName: senderProfile.name,
        isBroadcast: n.recipientUserId === null,
      };
    });
  return list;
};

export const fetchUnreadNotificationCount = async (userId) => {
  await simulateDelay(30);
  return notificationsDb.filter(
    (n) => (n.recipientUserId === null || n.recipientUserId === userId) && !n.isRead
  ).length;
};

export const markNotificationRead = async (notificationId) => {
  await simulateDelay(40);
  notificationsDb = notificationsDb.map((n) =>
    n.id === notificationId ? { ...n, isRead: true } : n
  );
  return { success: true };
};

export const markAllNotificationsRead = async (userId) => {
  await simulateDelay(50);
  notificationsDb = notificationsDb.map((n) =>
    n.recipientUserId === null || n.recipientUserId === userId
      ? { ...n, isRead: true }
      : n
  );
  return { success: true };
};

export const sendNotification = async ({
  recipientUserId = null,
  senderUserId,
  type = "general",
  title,
  body,
}) => {
  await simulateDelay(80);
  const created = {
    id: `ntf_${Date.now()}`,
    recipientUserId: recipientUserId || null,
    senderUserId: senderUserId || "usr1",
    type,
    title: title.trim(),
    body: body.trim(),
    isRead: false,
    createdAt: new Date().toISOString().slice(0, 19),
  };
  notificationsDb.unshift(created);
  appendAuditLog({
    actorUserId: senderUserId,
    action: "SEND_NOTIFICATION",
    targetType: recipientUserId ? "user" : "broadcast",
    targetId: recipientUserId || "all",
    detail: `Gửi thông báo "${created.title}" (${recipientUserId ? "cá nhân" : "toàn Khoa"})`,
  });
  return { success: true, notification: created };
};

export const deleteNotification = async (notificationId) => {
  await simulateDelay(50);
  notificationsDb = notificationsDb.filter((n) => n.id !== notificationId);
  return { success: true };
};

// ================= 13. ĐIỂM DANH BUỔI HỌC (ATTENDANCES) =================
export const fetchAttendanceSession = async ({ timetableId, sessionDate }) => {
  await simulateDelay(70);
  const slot = timetablesDb.find((t) => t.id === timetableId);
  if (!slot) return [];

  const classStudents = studentsDb.filter((s) => s.classId === slot.classId);
  return classStudents.map((stu) => {
    const existing = attendancesDb.find(
      (a) =>
        a.timetableId === timetableId &&
        a.studentId === stu.id &&
        a.sessionDate === sessionDate
    );
    return {
      studentId: stu.id,
      studentCode: stu.studentCode,
      fullName: stu.fullName,
      avatar: stu.avatar,
      status: existing?.status || "present",
      note: existing?.note || "",
      hasSavedRecord: Boolean(existing),
    };
  });
};

export const saveAttendanceBatch = async ({
  timetableId,
  sessionDate,
  records,
  lecturerId = null,
  recordedByUserId = null,
}) => {
  await simulateDelay(100);
  records.forEach((rec) => {
    const existing = attendancesDb.find(
      (a) =>
        a.timetableId === timetableId &&
        a.studentId === rec.studentId &&
        a.sessionDate === sessionDate
    );
    if (existing) {
      attendancesDb = attendancesDb.map((a) =>
        a.id === existing.id
          ? {
              ...a,
              status: rec.status,
              note: rec.note || "",
              recordedBy: lecturerId !== undefined ? lecturerId : a.recordedBy,
              recordedByUserId: recordedByUserId || a.recordedByUserId || null,
            }
          : a
      );
    } else {
      attendancesDb.push({
        id: `att_${Date.now()}_${rec.studentId}`,
        timetableId,
        studentId: rec.studentId,
        sessionDate,
        status: rec.status,
        note: rec.note || "",
        recordedBy: lecturerId || null,
        recordedByUserId: recordedByUserId || null,
      });
    }
  });
  return { success: true };
};

export const fetchStudentAttendanceSummary = async (studentId) => {
  await simulateDelay(80);
  const myRecords = attendancesDb
    .filter((a) => a.studentId === studentId)
    .sort((a, b) => (b.sessionDate || "").localeCompare(a.sessionDate || ""))
    .map((a) => {
      const slot = timetablesDb.find((t) => t.id === a.timetableId);
      const sub = subjectsDb.find((s) => s.id === slot?.subjectId);
      const lec = a.recordedBy ? lecturersDb.find((l) => l.id === a.recordedBy) : null;
      const recorderUser = a.recordedByUserId
        ? usersDb.find((u) => u.id === a.recordedByUserId)
        : null;
      const fallbackSlotLec = slot?.lecturerId
        ? lecturersDb.find((l) => l.id === slot.lecturerId)
        : null;
      const recordedByName = lec
        ? formatLecturer(lec)
        : recorderUser
        ? resolveUserDisplay(recorderUser).name
        : formatLecturer(fallbackSlotLec);
      return {
        ...a,
        subjectCode: sub?.subjectCode || "",
        subjectName: sub?.name || "Học phần",
        room: slot?.room || "",
        time: slot ? `${slot.startTime} - ${slot.endTime}` : "",
        lecturer: recordedByName,
      };
    });

  const total = myRecords.length;
  const present = myRecords.filter((r) => r.status === "present").length;
  const late = myRecords.filter((r) => r.status === "late").length;
  const absent = myRecords.filter((r) => r.status === "absent").length;
  const attendanceRate = total > 0 ? Math.round(((present + late) / total) * 100) : 100;
  const absentRate = total > 0 ? Math.round((absent / total) * 100) : 0;

  return {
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
  };
};

// ================= 14. LỊCH THI HỌC KỲ (EXAMS) =================
export const fetchExams = async ({
  studentId = null,
  classId = null,
  semesterId = null,
  examType = null,
} = {}) => {
  await simulateDelay(70);
  let targetClassId = classId;
  if (studentId && !targetClassId) {
    const stu = studentsDb.find((s) => s.id === studentId || s.studentCode === studentId);
    targetClassId = stu?.classId || null;
  }

  let list = [...examsDb];
  if (targetClassId) list = list.filter((e) => e.classId === targetClassId);
  if (semesterId) list = list.filter((e) => e.semesterId === semesterId);
  if (examType && examType !== "all") list = list.filter((e) => e.examType === examType);

  return list
    .sort((a, b) => (a.examDate || "").localeCompare(b.examDate || ""))
    .map((e) => {
      const sub = subjectsDb.find((s) => s.id === e.subjectId);
      const cls = classesDb.find((c) => c.id === e.classId);
      const sem = semestersDb.find((s) => s.id === e.semesterId);
      return {
        ...e,
        subjectCode: sub?.subjectCode || "",
        subjectName: sub?.name || "Học phần",
        credits: sub?.credits || 0,
        className: cls?.className || "",
        semesterCode: sem?.code || "",
      };
    });
};

export const createExam = async ({
  subjectId,
  semesterId = null,
  classId,
  examDate,
  startTime = "07:30",
  endTime = "09:00",
  room = "A2-201",
  examType = "final",
  format = "Tự luận",
}) => {
  await simulateDelay(80);
  const sem = semestersDb.find((s) => s.id === semesterId) || getCurrentSemester();
  const created = {
    id: `ex_${Date.now()}`,
    subjectId,
    semesterId: sem?.id || "sem1",
    classId,
    examDate: examDate || "2026-12-28",
    startTime,
    endTime,
    room: room.trim() || "A2-201",
    examType,
    format: format.trim() || "Tự luận",
  };
  examsDb.push(created);
  return { success: true, exam: created };
};

export const updateExam = async (
  examId,
  { subjectId, semesterId, classId, examDate, startTime, endTime, room, examType, format }
) => {
  await simulateDelay(70);
  examsDb = examsDb.map((e) =>
    e.id === examId
      ? {
          ...e,
          subjectId: subjectId ?? e.subjectId,
          semesterId: semesterId ?? e.semesterId,
          classId: classId ?? e.classId,
          examDate: examDate ?? e.examDate,
          startTime: startTime ?? e.startTime,
          endTime: endTime ?? e.endTime,
          room: room !== undefined ? room.trim() : e.room,
          examType: examType ?? e.examType,
          format: format !== undefined ? format.trim() : e.format,
        }
      : e
  );
  return { success: true };
};

export const deleteExam = async (examId) => {
  await simulateDelay(70);
  examsDb = examsDb.filter((e) => e.id !== examId);
  return { success: true };
};

// ================= 15. TỰ CẬP NHẬT TÀI KHOẢN (ĐỔI MẬT KHẨU & LIÊN HỆ) =================
export const changeUserPassword = async ({ userId, currentPassword, newPassword }) => {
  await simulateDelay(80);
  const account = usersDb.find((u) => u.id === userId);
  if (!account) return { success: false, message: "Không tìm thấy tài khoản." };
  if (account.password !== currentPassword) {
    return { success: false, message: "Mật khẩu hiện tại không chính xác!" };
  }
  if (!newPassword || newPassword.length < 3) {
    return { success: false, message: "Mật khẩu mới phải có ít nhất 3 ký tự!" };
  }

  usersDb = usersDb.map((u) => (u.id === userId ? { ...u, password: newPassword } : u));
  appendAuditLog({
    actorUserId: userId,
    action: "CHANGE_PASSWORD",
    targetType: "user",
    targetId: userId,
    detail: `Tài khoản "${account.username}" tự đổi mật khẩu`,
  });
  return { success: true };
};

export const updateOwnContactInfo = async ({ userId, email, phone }) => {
  await simulateDelay(80);
  const account = usersDb.find((u) => u.id === userId);
  if (!account) return { success: false, message: "Không tìm thấy tài khoản." };

  if (account.studentId) {
    studentsDb = studentsDb.map((s) =>
      s.id === account.studentId
        ? { ...s, email: email?.trim() ?? s.email, phone: phone?.trim() ?? s.phone }
        : s
    );
    return { success: true };
  }
  if (account.lecturerId) {
    lecturersDb = lecturersDb.map((l) =>
      l.id === account.lecturerId
        ? { ...l, email: email?.trim() ?? l.email, phone: phone?.trim() ?? l.phone }
        : l
    );
    return { success: true };
  }
  return { success: false, message: "Tài khoản hệ thống IT không có hồ sơ liên hệ cá nhân." };
};
