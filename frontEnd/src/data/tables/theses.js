// Table: theses (Đề tài Khóa luận & Đồ án tốt nghiệp)
// PK: id | FK: studentId -> students.id, mentorId -> lecturers.id, semesterId -> semesters.id
export const THESES_TABLE = [
  {
    id: "tp1",
    studentId: "stu1",
    mentorId: "lec2",
    semesterId: "sem1",
    title: "Xây dựng hệ thống nhận diện khuôn mặt điểm danh sinh viên",
    status: "in_progress", // in_progress | defended
    defenseDate: "2026-12-15",
    councilRoom: "A3-204",
    score: null,
  },
  {
    id: "tp2",
    studentId: "stu2",
    mentorId: "lec1",
    semesterId: "sem2",
    title: "Ứng dụng AI phân loại rác thải tự động",
    status: "defended",
    defenseDate: "2026-06-20",
    councilRoom: "B1-102",
    score: 9.2,
  },
  {
    id: "tp3",
    studentId: "stu4",
    mentorId: "lec4",
    semesterId: "sem1",
    title: "Nghiên cứu kiến trúc Microservices cho hệ thống E-commerce",
    status: "in_progress",
    defenseDate: "2026-12-18",
    councilRoom: "A3-205",
    score: null,
  },
];
