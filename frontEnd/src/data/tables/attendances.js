// Table: attendances (Điểm danh buổi học theo thời khóa biểu)
// PK: id | Unique: (timetableId, studentId, sessionDate)
// FK: timetableId -> timetables.id, studentId -> students.id, recordedBy -> lecturers.id, recordedByUserId -> users.id
export const ATTENDANCES_TABLE = [
  // Buổi 1: tt1 (Lập trình Di động nâng cao - lớp cls1) ngày 2026-12-07
  { id: "att1", timetableId: "tt1", studentId: "stu1", sessionDate: "2026-12-07", status: "present", note: "", recordedBy: "lec1", recordedByUserId: "usr1" },
  { id: "att2", timetableId: "tt1", studentId: "stu3", sessionDate: "2026-12-07", status: "absent", note: "Vắng không phép", recordedBy: "lec1", recordedByUserId: "usr1" },
  { id: "att3", timetableId: "tt1", studentId: "stu4", sessionDate: "2026-12-07", status: "present", note: "", recordedBy: "lec1", recordedByUserId: "usr1" },
  { id: "att4", timetableId: "tt1", studentId: "stu5", sessionDate: "2026-12-07", status: "late", note: "Trễ 15 phút", recordedBy: "lec1", recordedByUserId: "usr1" },

  // Buổi 2: tt1 (Lập trình Di động nâng cao - lớp cls1) ngày 2026-12-14
  { id: "att5", timetableId: "tt1", studentId: "stu1", sessionDate: "2026-12-14", status: "present", note: "", recordedBy: "lec1", recordedByUserId: "usr1" },
  { id: "att6", timetableId: "tt1", studentId: "stu3", sessionDate: "2026-12-14", status: "absent", note: "Bảo lưu / nghỉ học", recordedBy: "lec1", recordedByUserId: "usr1" },
  { id: "att7", timetableId: "tt1", studentId: "stu4", sessionDate: "2026-12-14", status: "present", note: "", recordedBy: "lec1", recordedByUserId: "usr1" },
  { id: "att8", timetableId: "tt1", studentId: "stu5", sessionDate: "2026-12-14", status: "present", note: "", recordedBy: "lec1", recordedByUserId: "usr1" },

  // Buổi 3: tt2 (Kiến trúc Phần mềm - lớp cls1) ngày 2026-12-14
  { id: "att9", timetableId: "tt2", studentId: "stu1", sessionDate: "2026-12-14", status: "late", note: "Trễ 10 phút", recordedBy: "lec2", recordedByUserId: "usr2" },
  { id: "att10", timetableId: "tt2", studentId: "stu3", sessionDate: "2026-12-14", status: "absent", note: "", recordedBy: "lec2", recordedByUserId: "usr2" },
  { id: "att11", timetableId: "tt2", studentId: "stu4", sessionDate: "2026-12-14", status: "present", note: "", recordedBy: "lec2", recordedByUserId: "usr2" },
  { id: "att12", timetableId: "tt2", studentId: "stu5", sessionDate: "2026-12-14", status: "present", note: "", recordedBy: "lec2", recordedByUserId: "usr2" },

  // Buổi 4: tt6 (Kỹ thuật lập trình - lớp cls2) ngày 2026-12-09
  { id: "att13", timetableId: "tt6", studentId: "stu2", sessionDate: "2026-12-09", status: "present", note: "", recordedBy: "lec2", recordedByUserId: "usr2" },
  { id: "att14", timetableId: "tt6", studentId: "stu6", sessionDate: "2026-12-09", status: "absent", note: "Không phép", recordedBy: "lec2", recordedByUserId: "usr2" },
];
