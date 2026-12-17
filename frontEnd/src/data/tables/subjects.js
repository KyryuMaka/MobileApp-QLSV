// Table: subjects (Danh mục học phần / môn học)
// PK: id | FK: majorId -> majors.id
export const SUBJECTS_TABLE = [
  { id: "sub1", subjectCode: "IT301", name: "Lập trình Di động nâng cao", credits: 3, majorId: "maj1" },
  { id: "sub2", subjectCode: "IT202", name: "Cơ sở dữ liệu", credits: 4, majorId: "maj1" },
  { id: "sub3", subjectCode: "IT205", name: "Mạng máy tính", credits: 3, majorId: "maj1" },
  { id: "sub4", subjectCode: "IT208", name: "Cấu trúc dữ liệu & Giải thuật", credits: 4, majorId: "maj1" },
  { id: "sub5", subjectCode: "SE301", name: "Kiến trúc Phần mềm", credits: 3, majorId: "maj2" },
  { id: "sub6", subjectCode: "IT310", name: "An toàn & Bảo mật Hệ thống", credits: 3, majorId: "maj1" },
  { id: "sub7", subjectCode: "IT401", name: "Đồ án Chuyên ngành CNTT", credits: 4, majorId: "maj1" },
  { id: "sub8", subjectCode: "SE101", name: "Kỹ thuật lập trình", credits: 3, majorId: "maj2" },
  { id: "sub9", subjectCode: "SE104", name: "Kiến trúc máy tính", credits: 3, majorId: "maj2" },
  { id: "sub10", subjectCode: "IS204", name: "Phân tích Nghiệp vụ (BA)", credits: 3, majorId: "maj3" },
  { id: "sub11", subjectCode: "MA101", name: "Giải tích 1", credits: 3, majorId: "maj1" },
  { id: "sub12", subjectCode: "MA102", name: "Đại số tuyến tính", credits: 3, majorId: "maj1" },
];
