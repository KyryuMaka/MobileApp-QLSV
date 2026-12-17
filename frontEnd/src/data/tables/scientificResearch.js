// Table: scientific_research (Nghiên cứu khoa học sinh viên)
// PK: id | FK: leadStudentId -> students.id, mentorId -> lecturers.id
export const SCIENTIFIC_RESEARCH_TABLE = [
  {
    id: "sr1",
    leadStudentId: "stu1",
    mentorId: "lec2",
    title: "Nghiên cứu mô hình LLM ứng dụng trong cố vấn học tập",
    award: "Giải Nhì NCKH Cấp Trường 2026",
    status: "approved", // reviewing | approved | finished
  },
  {
    id: "sr2",
    leadStudentId: "stu5",
    mentorId: "lec1",
    title: "Ứng dụng IoT giám sát độ ẩm đất trong nông nghiệp thông minh",
    award: "Chưa nghiệm thu",
    status: "reviewing",
  },
  {
    id: "sr3",
    leadStudentId: "stu2",
    mentorId: "lec4",
    title: "Xây dựng hệ thống Blockchain truy xuất nguồn gốc nông sản",
    award: "Giải Khuyến Khích Hackathon 2026",
    status: "finished",
  },
];
