// Table: graduation_standards (Chuẩn đầu ra tốt nghiệp theo từng sinh viên - tách sạch khỏi UI icon)
// PK: id | FK: studentId -> students.id | Unique: (studentId, category)
export const GRADUATION_STANDARDS_TABLE = [
  // SV001
  { id: "gs1", studentId: "stu1", category: "english", title: "Ngoại ngữ (Tiếng Anh)", detail: "TOEIC 550 / B1 Khung Châu Âu", status: "passed" },
  { id: "gs2", studentId: "stu1", category: "it", title: "Tin học Quốc tế", detail: "Chứng chỉ MOS / IC3 Đạt yêu cầu", status: "passed" },
  { id: "gs3", studentId: "stu1", category: "defense", title: "Giáo dục Quốc phòng - An ninh", detail: "Hoàn thành đủ 4 học phần GDQP", status: "passed" },
  { id: "gs4", studentId: "stu1", category: "pe", title: "Giáo dục Thể chất", detail: "Còn nợ học phần GDTC 3 (Bóng chuyền)", status: "pending" },

  // SV002
  { id: "gs5", studentId: "stu2", category: "english", title: "Ngoại ngữ (Tiếng Anh)", detail: "IELTS 6.5 (Đã quy đổi đạt chuẩn)", status: "passed" },
  { id: "gs6", studentId: "stu2", category: "it", title: "Tin học Quốc tế", detail: "Chứng chỉ MOS Excel & Word", status: "passed" },
  { id: "gs7", studentId: "stu2", category: "defense", title: "Giáo dục Quốc phòng - An ninh", detail: "Hoàn thành đủ 4 học phần GDQP", status: "passed" },
  { id: "gs8", studentId: "stu2", category: "pe", title: "Giáo dục Thể chất", detail: "Hoàn thành đủ 3 học phần GDTC", status: "passed" },

  // SV003
  { id: "gs9", studentId: "stu3", category: "english", title: "Ngoại ngữ (Tiếng Anh)", detail: "Chưa nộp chứng chỉ ngoại ngữ", status: "pending" },
  { id: "gs10", studentId: "stu3", category: "it", title: "Tin học Quốc tế", detail: "Chưa nộp chứng chỉ IC3/MOS", status: "pending" },
  { id: "gs11", studentId: "stu3", category: "defense", title: "Giáo dục Quốc phòng - An ninh", detail: "Hoàn thành đủ 4 học phần GDQP", status: "passed" },
  { id: "gs12", studentId: "stu3", category: "pe", title: "Giáo dục Thể chất", detail: "Còn nợ 2 học phần GDTC", status: "pending" },

  // SV004
  { id: "gs13", studentId: "stu4", category: "english", title: "Ngoại ngữ (Tiếng Anh)", detail: "TOEIC 620 (Đạt yêu cầu)", status: "passed" },
  { id: "gs14", studentId: "stu4", category: "it", title: "Tin học Quốc tế", detail: "Chứng chỉ IC3 GS6", status: "passed" },
  { id: "gs15", studentId: "stu4", category: "defense", title: "Giáo dục Quốc phòng - An ninh", detail: "Hoàn thành đủ 4 học phần GDQP", status: "passed" },
  { id: "gs16", studentId: "stu4", category: "pe", title: "Giáo dục Thể chất", detail: "Hoàn thành đủ 3 học phần GDTC", status: "passed" },

  // SV005
  { id: "gs17", studentId: "stu5", category: "english", title: "Ngoại ngữ (Tiếng Anh)", detail: "Đang luyện thi TOEIC", status: "pending" },
  { id: "gs18", studentId: "stu5", category: "it", title: "Tin học Quốc tế", detail: "Chứng chỉ MOS Word", status: "passed" },
  { id: "gs19", studentId: "stu5", category: "defense", title: "Giáo dục Quốc phòng - An ninh", detail: "Hoàn thành đủ 4 học phần GDQP", status: "passed" },
  { id: "gs20", studentId: "stu5", category: "pe", title: "Giáo dục Thể chất", detail: "Còn nợ học phần GDTC 2", status: "pending" },

  // SV006
  { id: "gs21", studentId: "stu6", category: "english", title: "Ngoại ngữ (Tiếng Anh)", detail: "Chưa nộp chứng chỉ ngoại ngữ", status: "pending" },
  { id: "gs22", studentId: "stu6", category: "it", title: "Tin học Quốc tế", detail: "Chưa nộp chứng chỉ tin học", status: "pending" },
  { id: "gs23", studentId: "stu6", category: "defense", title: "Giáo dục Quốc phòng - An ninh", detail: "Đang đăng ký học phần GDQP", status: "pending" },
  { id: "gs24", studentId: "stu6", category: "pe", title: "Giáo dục Thể chất", detail: "Hoàn thành 1/3 học phần GDTC", status: "pending" },
];
