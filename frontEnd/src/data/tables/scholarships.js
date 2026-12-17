// Table: scholarships (Học bổng cấp cho sinh viên)
// PK: id | FK: studentId -> students.id, semesterId -> semesters.id
export const SCHOLARSHIPS_TABLE = [
  {
    id: "sch1",
    studentId: "stu1",
    semesterId: "sem1",
    name: "Học bổng Khuyến khích Khá (100% học phí)",
    amount: 11500000,
  },
  {
    id: "sch2",
    studentId: "stu2",
    semesterId: "sem1",
    name: "Học bổng Doanh nghiệp FPT (15.000.000 VNĐ)",
    amount: 15000000,
  },
];
