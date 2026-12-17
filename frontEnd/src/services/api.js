// src/services/api.js
// Tầng dịch vụ gọi REST API thật tới Express + Sequelize + MySQL (XAMPP)
// Toàn bộ 24 màn hình Frontend giữ nguyên chữ ký hàm và cấu trúc dữ liệu.

import apiClient, { setAuthToken } from "../api/client";

// Cache đồng bộ ma trận RBAC từ MySQL để hasPermission(role, key) hoạt động tức thì khi render UI
let rolePermissionsCache = [];

const syncPermissionCacheFromMatrix = (matrix = []) => {
  if (Array.isArray(matrix)) {
    rolePermissionsCache = matrix;
  }
};

const safeRequest = async (fn) => {
  try {
    return await fn();
  } catch (err) {
    return { success: false, message: err?.message || "Đã xảy ra lỗi kết nối máy chủ." };
  }
};

// ================= 1. XÁC THỰC & PHÂN QUYỀN (AUTH & RBAC) =================
export const hasPermission = (role, permissionKey) => {
  if (!role) return false;
  if (role === "super_admin") return true;
  const rule = rolePermissionsCache.find(
    (rp) => rp.role === role && rp.permissionKey === permissionKey
  );
  return Boolean(rule?.allowed);
};

export const authenticateUser = async (username, password) => {
  const res = await safeRequest(() =>
    apiClient.post("/auth/login", { username, password })
  );
  if (!res?.success || !res?.token) {
    return {
      success: false,
      message: res?.message || "Tài khoản hoặc mật khẩu không chính xác!",
    };
  }

  setAuthToken(res.token);

  // Nạp ngay bảng role_permissions từ MySQL vào cache đồng bộ cho toàn ứng dụng
  try {
    const rbac = await apiClient.get("/admin/permissions");
    syncPermissionCacheFromMatrix(rbac?.matrix || []);
  } catch {
    // Fallback từ danh sách quyền trả về trong login response
    if (Array.isArray(res.permissions)) {
      rolePermissionsCache = res.permissions.map((key, idx) => ({
        id: `cache_${idx}`,
        role: res.user?.role,
        permissionKey: key,
        allowed: true,
      }));
    }
  }

  return { success: true, user: res.user, token: res.token };
};

export const logoutUser = () => {
  setAuthToken(null);
  rolePermissionsCache = [];
};

// ================= 1B. QUẢN TRỊ TÀI KHOẢN, PHÂN QUYỀN & AUDIT LOG (SUPER ADMIN) =================
export const fetchUsers = async () => apiClient.get("/admin/users");

export const createUser = async (payload) =>
  safeRequest(() => apiClient.post("/admin/users", payload));

export const updateUserRole = async (userId, newRole) =>
  safeRequest(() => apiClient.patch(`/admin/users/${userId}/role`, { role: newRole }));

export const toggleUserActive = async (userId) =>
  safeRequest(() => apiClient.patch(`/admin/users/${userId}/toggle-active`));

export const resetUserPassword = async (userId, newPassword = null) =>
  safeRequest(() =>
    apiClient.post(
      `/admin/users/${userId}/reset-password`,
      newPassword ? { newPassword } : {}
    )
  );

export const deleteUser = async (userId) =>
  safeRequest(() => apiClient.delete(`/admin/users/${userId}`));

export const fetchRolePermissions = async () => {
  const data = await apiClient.get("/admin/permissions");
  syncPermissionCacheFromMatrix(data?.matrix || []);
  return data;
};

export const toggleRolePermission = async (role, permissionKey) => {
  const res = await safeRequest(() =>
    apiClient.patch("/admin/permissions/toggle", { role, permissionKey })
  );
  if (res?.success) {
    // Cập nhật tức thì cache RBAC cục bộ
    const idx = rolePermissionsCache.findIndex(
      (rp) => rp.role === role && rp.permissionKey === permissionKey
    );
    if (idx >= 0) {
      rolePermissionsCache[idx] = { ...rolePermissionsCache[idx], allowed: res.allowed };
    } else {
      rolePermissionsCache.push({
        id: `rp_${Date.now()}`,
        role,
        permissionKey,
        allowed: res.allowed,
      });
    }
  }
  return res;
};

export const fetchAuditLogs = async () => apiClient.get("/admin/audit-logs");

// ================= 1C. CÀI ĐẶT IT: DANH MỤC DOMAIN & LOGO THƯƠNG HIỆU =================
export const fetchEmailDomains = async () => apiClient.get("/admin/domains");
export const createEmailDomain = async (data) =>
  safeRequest(() => apiClient.post("/admin/domains", data));
export const updateEmailDomain = async (id, data) =>
  safeRequest(() => apiClient.put(`/admin/domains/${id}`, data));
export const setDefaultEmailDomain = async (id) =>
  safeRequest(() => apiClient.patch(`/admin/domains/${id}/set-default`));
export const deleteEmailDomain = async (id) =>
  safeRequest(() => apiClient.delete(`/admin/domains/${id}`));

export const fetchAppBranding = async () => apiClient.get("/branding");
export const uploadAppLogo = async ({ imageBase64, mimeType }) =>
  safeRequest(() =>
    apiClient.post("/admin/branding/logo", { imageBase64, mimeType })
  );
export const updateAppBranding = async (data) =>
  safeRequest(() => apiClient.put("/admin/branding", data));
export const resetAppLogo = async () =>
  safeRequest(() => apiClient.delete("/admin/branding/logo"));

// ================= 2. DANH MỤC NỀN (MASTER DATA: MAJORS, SEMESTERS, SUBJECTS, LECTURERS, CLASSES) =================
export const fetchMajors = async () => apiClient.get("/majors");
export const createMajor = async (data) => safeRequest(() => apiClient.post("/majors", data));
export const updateMajor = async (id, data) =>
  safeRequest(() => apiClient.put(`/majors/${id}`, data));
export const deleteMajor = async (id) =>
  safeRequest(() => apiClient.delete(`/majors/${id}`));

export const fetchSemesters = async () => apiClient.get("/semesters");
export const createSemester = async (data) =>
  safeRequest(() => apiClient.post("/semesters", data));
export const updateSemester = async (id, data) =>
  safeRequest(() => apiClient.put(`/semesters/${id}`, data));
export const setCurrentSemester = async (id) =>
  safeRequest(() => apiClient.patch(`/semesters/${id}/set-current`));
export const deleteSemester = async (id) =>
  safeRequest(() => apiClient.delete(`/semesters/${id}`));

export const fetchSubjects = async () => apiClient.get("/subjects");
export const createSubject = async (data) =>
  safeRequest(() => apiClient.post("/subjects", data));
export const updateSubject = async (id, data) =>
  safeRequest(() => apiClient.put(`/subjects/${id}`, data));
export const deleteSubject = async (id) =>
  safeRequest(() => apiClient.delete(`/subjects/${id}`));

export const fetchLecturers = async () => apiClient.get("/lecturers");
export const createLecturer = async (data) =>
  safeRequest(() => apiClient.post("/lecturers", data));
export const updateLecturer = async (id, data) =>
  safeRequest(() => apiClient.put(`/lecturers/${id}`, data));
export const deleteLecturer = async (id) =>
  safeRequest(() => apiClient.delete(`/lecturers/${id}`));
export const resetLecturerPassword = async (lecturerId, newPassword = "123") =>
  safeRequest(() =>
    apiClient.post(`/lecturers/${lecturerId}/reset-password`, { newPassword })
  );

export const fetchClasses = async () => apiClient.get("/classes");
export const createClass = async (data) =>
  safeRequest(() => apiClient.post("/classes", data));
export const updateClass = async (classId, data) =>
  safeRequest(() => apiClient.put(`/classes/${classId}`, data));
export const assignClassAdvisor = async (classId, advisorId) =>
  safeRequest(() => apiClient.patch(`/classes/${classId}/advisor`, { advisorId }));
export const deleteClass = async (classId) =>
  safeRequest(() => apiClient.delete(`/classes/${classId}`));

// ================= 3. SINH VIÊN (STUDENTS CRUD) =================
export const fetchStudents = async ({ classId = null, advisorId = null } = {}) => {
  const params = {};
  if (classId) params.classId = classId;
  if (advisorId) params.advisorId = advisorId;
  return apiClient.get("/students", { params });
};

export const fetchStudentById = async (id) => apiClient.get(`/students/${id}`);
export const createStudent = async (data) => apiClient.post("/students", data);
export const updateStudent = async (id, data) => apiClient.put(`/students/${id}`, data);
export const deleteStudent = async (id) =>
  safeRequest(() => apiClient.delete(`/students/${id}`));
export const resetStudentPassword = async (studentId, newPassword = null) =>
  safeRequest(() =>
    apiClient.post(
      `/students/${studentId}/reset-password`,
      newPassword ? { newPassword } : {}
    )
  );
export const uploadStudentAvatar = async (studentId, { imageBase64, mimeType }) =>
  safeRequest(() =>
    apiClient.post(`/students/${studentId}/avatar`, { imageBase64, mimeType })
  );

// ================= 4. ĐIỂM HỌC PHẦN & CHUẨN ĐẦU RA =================
export const addOrUpdateGrade = async ({ studentId, subjectId, semesterId, score }) =>
  apiClient.post(`/students/${studentId}/grades`, { subjectId, semesterId, score });

export const deleteGrade = async (gradeId) => apiClient.delete(`/grades/${gradeId}`);

export const updateGraduationStandard = async (standardId, { status, detail }) =>
  apiClient.put(`/graduation-standards/${standardId}`, { status, detail });

export const toggleGraduationStandard = async (standardId, detail = null) =>
  apiClient.patch(`/graduation-standards/${standardId}/toggle`, { detail });

// ================= 5. THỜI KHÓA BIỂU (TIMETABLES) =================
export const fetchTimetable = async (params = {}) => {
  const clean = {};
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== "") clean[k] = v;
  });
  return apiClient.get("/timetables", { params: clean });
};

export const createTimetableSlot = async (data) =>
  safeRequest(() => apiClient.post("/timetables", data));
export const updateTimetableSlot = async (slotId, data) =>
  safeRequest(() => apiClient.put(`/timetables/${slotId}`, data));
export const deleteTimetableSlot = async (slotId) =>
  safeRequest(() => apiClient.delete(`/timetables/${slotId}`));

// ================= 6. KHÓA LUẬN, THỰC TẬP, NCKH =================
export const fetchTheses = async ({ mentorId = null, studentId = null } = {}) => {
  const params = {};
  if (mentorId) params.mentorId = mentorId;
  if (studentId) params.studentId = studentId;
  return apiClient.get("/theses", { params });
};
export const createThesis = async (data) =>
  safeRequest(() => apiClient.post("/theses", data));
export const updateThesis = async (id, data) =>
  safeRequest(() => apiClient.put(`/theses/${id}`, data));
export const gradeThesis = async (thesisId, score) =>
  safeRequest(() => apiClient.patch(`/theses/${thesisId}/grade`, { score }));
export const deleteThesis = async (id) =>
  safeRequest(() => apiClient.delete(`/theses/${id}`));

export const fetchInternships = async ({ supervisorId = null, studentId = null } = {}) => {
  const params = {};
  if (supervisorId) params.supervisorId = supervisorId;
  if (studentId) params.studentId = studentId;
  return apiClient.get("/internships", { params });
};
export const createInternship = async (data) =>
  safeRequest(() => apiClient.post("/internships", data));
export const updateInternship = async (id, data) =>
  safeRequest(() => apiClient.put(`/internships/${id}`, data));
export const updateInternshipScores = async (id, scores) =>
  safeRequest(() => apiClient.patch(`/internships/${id}/scores`, scores));
export const deleteInternship = async (id) =>
  safeRequest(() => apiClient.delete(`/internships/${id}`));

export const fetchResearch = async ({ mentorId = null, studentId = null } = {}) => {
  const params = {};
  if (mentorId) params.mentorId = mentorId;
  if (studentId) params.studentId = studentId;
  return apiClient.get("/research", { params });
};
export const createResearch = async (data) =>
  safeRequest(() => apiClient.post("/research", data));
export const updateResearch = async (id, data) =>
  safeRequest(() => apiClient.put(`/research/${id}`, data));
export const updateResearchStatus = async (id, data) =>
  safeRequest(() => apiClient.patch(`/research/${id}/status`, data));
export const deleteResearch = async (id) =>
  safeRequest(() => apiClient.delete(`/research/${id}`));

// ================= 7. CẢNH BÁO HỌC VỤ =================
export const fetchWarnings = async ({
  advisorId = null,
  semesterId = null,
  studentId = null,
} = {}) => {
  const params = {};
  if (advisorId) params.advisorId = advisorId;
  if (semesterId) params.semesterId = semesterId;
  if (studentId) params.studentId = studentId;
  return apiClient.get("/warnings", { params });
};
export const markWarningNotified = async (warningId) =>
  safeRequest(() => apiClient.patch(`/warnings/${warningId}/notify`));
export const createWarning = async (data) =>
  safeRequest(() => apiClient.post("/warnings", data));
export const updateWarning = async (warningId, data) =>
  safeRequest(() => apiClient.put(`/warnings/${warningId}`, data));
export const deleteWarning = async (warningId) =>
  safeRequest(() => apiClient.delete(`/warnings/${warningId}`));
export const scanLowGpaWarnings = async (semesterId = null) =>
  safeRequest(() => apiClient.post("/warnings/scan-gpa", { semesterId }));

// ================= 8. ĐƠN TỪ HỌC VỤ =================
export const fetchRequests = async ({ studentId = null } = {}) => {
  const params = {};
  if (studentId) params.studentId = studentId;
  return apiClient.get("/requests", { params });
};
export const createStudentRequest = async (data) => apiClient.post("/requests", data);
export const cancelStudentRequest = async (requestId) =>
  safeRequest(() => apiClient.delete(`/requests/${requestId}`));
export const reviewStudentRequest = async (requestId, status) =>
  safeRequest(() => apiClient.patch(`/requests/${requestId}/review`, { status }));

// ================= 9. HỌC PHÍ & HỌC BỔNG =================
export const fetchFinance = async ({ semesterId = null, studentId = null } = {}) => {
  const params = {};
  if (semesterId) params.semesterId = semesterId;
  if (studentId) params.studentId = studentId;
  return apiClient.get("/finance", { params });
};
export const createTuition = async (data) =>
  safeRequest(() => apiClient.post("/finance/tuitions", data));
export const markTuitionReminded = async (tuitionId) =>
  safeRequest(() => apiClient.patch(`/finance/tuitions/${tuitionId}/remind`));
export const confirmTuitionPaid = async (tuitionId) =>
  safeRequest(() => apiClient.patch(`/finance/tuitions/${tuitionId}/confirm-paid`));
export const recordTuitionPayment = async (tuitionId, amount) =>
  safeRequest(() => apiClient.post(`/finance/tuitions/${tuitionId}/pay`, { amount }));
export const grantScholarship = async (data) =>
  safeRequest(() => apiClient.post("/finance/scholarships", data));
export const revokeScholarship = async (scholarshipId) =>
  safeRequest(() => apiClient.delete(`/finance/scholarships/${scholarshipId}`));

// ================= 10. SỰ KIỆN & ĐIỂM RÈN LUYỆN =================
export const fetchEvents = async ({ studentId = null, semesterId = null } = {}) => {
  const params = {};
  if (studentId) params.studentId = studentId;
  if (semesterId) params.semesterId = semesterId;
  return apiClient.get("/events", { params });
};
export const toggleEventRegistration = async (eventId, studentId) =>
  safeRequest(() => apiClient.post(`/events/${eventId}/register`, { studentId }));
export const checkInEvent = async (eventId, studentId) =>
  safeRequest(() => apiClient.post(`/events/${eventId}/checkin`, { studentId }));
export const createEvent = async (data) =>
  safeRequest(() => apiClient.post("/events", data));
export const updateEvent = async (eventId, data) =>
  safeRequest(() => apiClient.put(`/events/${eventId}`, data));
export const deleteEvent = async (eventId) =>
  safeRequest(() => apiClient.delete(`/events/${eventId}`));
export const fetchEventParticipants = async (eventId) =>
  apiClient.get(`/events/${eventId}/participants`);

// ================= 11. PHÂN TÍCH & BÁO CÁO =================
export const fetchAnalyticsData = async (params = {}) => {
  const query =
    typeof params === "string"
      ? { semesterId: params }
      : params || {};
  return apiClient.get("/analytics", { params: query });
};

// ================= 12. HỘP THƯ THÔNG BÁO (NOTIFICATIONS) =================
export const fetchNotifications = async () => apiClient.get("/notifications");
export const fetchUnreadNotificationCount = async () => {
  const res = await apiClient.get("/notifications/unread-count");
  return Number(res?.count) || 0;
};
export const markNotificationRead = async (notificationId) =>
  safeRequest(() => apiClient.patch(`/notifications/${notificationId}/read`));
export const markAllNotificationsRead = async () =>
  safeRequest(() => apiClient.patch("/notifications/read-all"));
export const sendNotification = async (data) =>
  safeRequest(() => apiClient.post("/notifications", data));
export const deleteNotification = async (notificationId) =>
  safeRequest(() => apiClient.delete(`/notifications/${notificationId}`));

// ================= 13. ĐIỂM DANH BUỔI HỌC (ATTENDANCES) =================
export const fetchAttendanceSession = async ({ timetableId, sessionDate }) =>
  apiClient.get("/attendances/session", { params: { timetableId, sessionDate } });

export const saveAttendanceBatch = async ({ timetableId, sessionDate, records }) =>
  safeRequest(() =>
    apiClient.post("/attendances/batch", { timetableId, sessionDate, records })
  );

export const fetchStudentAttendanceSummary = async (studentId) =>
  apiClient.get(`/attendances/student/${studentId}`);

// ================= 14. LỊCH THI HỌC KỲ (EXAMS) =================
export const fetchExams = async ({
  studentId = null,
  classId = null,
  semesterId = null,
  examType = null,
} = {}) => {
  const params = {};
  if (studentId) params.studentId = studentId;
  if (classId) params.classId = classId;
  if (semesterId) params.semesterId = semesterId;
  if (examType) params.examType = examType;
  return apiClient.get("/exams", { params });
};
export const createExam = async (data) =>
  safeRequest(() => apiClient.post("/exams", data));
export const updateExam = async (examId, data) =>
  safeRequest(() => apiClient.put(`/exams/${examId}`, data));
export const deleteExam = async (examId) =>
  safeRequest(() => apiClient.delete(`/exams/${examId}`));

// ================= 15. TỰ CẬP NHẬT TÀI KHOẢN (ĐỔI MẬT KHẨU & LIÊN HỆ) =================
export const changeUserPassword = async ({ currentPassword, newPassword }) =>
  safeRequest(() =>
    apiClient.put("/auth/change-password", { currentPassword, newPassword })
  );

export const updateOwnContactInfo = async ({ email, phone }) => {
  const payload = { phone };
  if (email !== undefined) payload.email = email;
  return safeRequest(() => apiClient.put("/auth/contact", payload));
};
