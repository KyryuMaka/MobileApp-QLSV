// Table: event_registrations (Bảng trung gian Sinh viên <-> Sự kiện, dùng tính Điểm Rèn Luyện)
// PK: id | FK: eventId -> events.id, studentId -> students.id
export const EVENT_REGISTRATIONS_TABLE = [
  { id: "er1", eventId: "ev1", studentId: "stu1", checkedIn: true, checkedInAt: "2026-11-20 08:25" },
  { id: "er2", eventId: "ev2", studentId: "stu1", checkedIn: true, checkedInAt: "2026-12-05 08:05" },
  { id: "er3", eventId: "ev1", studentId: "stu2", checkedIn: true, checkedInAt: "2026-11-20 08:20" },
  { id: "er4", eventId: "ev2", studentId: "stu2", checkedIn: true, checkedInAt: "2026-12-05 08:10" },
  { id: "er5", eventId: "ev3", studentId: "stu2", checkedIn: true, checkedInAt: "2026-12-12 13:55" },
  { id: "er6", eventId: "ev1", studentId: "stu4", checkedIn: true, checkedInAt: "2026-11-20 08:30" },
  { id: "er7", eventId: "ev2", studentId: "stu5", checkedIn: false, checkedInAt: null },
];
