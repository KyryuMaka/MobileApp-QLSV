// Table: graduation_standards (Chuẩn đầu ra tốt nghiệp theo từng sinh viên)
// PK: id | FK: studentId -> students.id
export const GRADUATION_STANDARDS_TABLE = [
  // SV001
  { id: "gs1", studentId: "stu1", category: "english", title: "Ngoại ngữ (Tiếng Anh)", detail: "TOEIC 550 / B1 Khung Châu Âu", status: "passed", icon: "language" },
  { id: "gs2", studentId: "stu1", category: "it", title: "Tin học Quốc tế", detail: "Chứng chỉ MOS / IC3 Đạt yêu cầu", status: "passed", icon: "laptop" },
  { id: "gs3", studentId: "stu1", category: "defense", title: "Giáo dục Quốc phòng - An ninh", detail: "Hoàn thành đủ 4 học phần GDQP", status: "passed", icon: "shield-checkmark" },
  { id: "gs4", studentId: "stu1", category: "pe", title: "Giáo dục Thể chất", detail: "Còn nợ học phần GDTC 3 (Bóng chuyền)", status: "pending", icon: "fitness" },

  // SV002
  { id: "gs5", studentId: "stu2", category: "english", title: "Ngoại ngữ (Tiếng Anh)", detail: "IELTS 6.5 (Đã quy đổi đạt chuẩn)", status: "passed", icon: "language" },
  { id: "gs6", studentId: "stu2", category: "it", title: "Tin học Quốc tế", detail: "Chứng chỉ MOS Excel & Word", status: "passed", icon: "laptop" },
  { id: "gs7", studentId: "stu2", category: "defense", title: "Giáo dục Quốc phòng - An ninh", detail: "Hoàn thành đủ 4 học phần GDQP", status: "passed", icon: "shield-checkmark" },
  { id: "gs8", studentId: "stu2", category: "pe", title: "Giáo dục Thể chất", detail: "Hoàn thành đủ 3 học phần GDTC", status: "passed", icon: "fitness" },

  // SV003
  { id: "gs9", studentId: "stu3", category: "english", title: "Ngoại ngữ (Tiếng Anh)", detail: "Chưa nộp chứng chỉ ngoại ngữ", status: "pending", icon: "language" },
  { id: "gs10", studentId: "stu3", category: "it", title: "Tin học Quốc tế", detail: "Chưa nộp chứng chỉ IC3/MOS", status: "pending", icon: "laptop" },
  { id: "gs11", studentId: "stu3", category: "defense", title: "Giáo dục Quốc phòng - An ninh", detail: "Hoàn thành đủ 4 học phần GDQP", status: "passed", icon: "shield-checkmark" },
  { id: "gs12", studentId: "stu3", category: "pe", title: "Giáo dục Thể chất", detail: "Còn nợ 2 học phần GDTC", status: "pending", icon: "fitness" },
];
