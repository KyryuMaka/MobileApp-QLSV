// Table: academic_warnings (Cảnh báo học vụ)
// PK: id | FK: studentId -> students.id, semesterId -> semesters.id
export const ACADEMIC_WARNINGS_TABLE = [
  {
    id: "w1",
    studentId: "stu3",
    semesterId: "sem1",
    warningLevel: 2, // Mức 1, 2, 3 (Mức 3: Xét buộc thôi học)
    cumulativeGpa: 1.45,
    debtCredits: 16,
    reason: "GPA liên tiếp 2 học kỳ dưới 1.5",
    notifiedAt: null,
  },
  {
    id: "w2",
    studentId: "stu6",
    semesterId: "sem1",
    warningLevel: 1,
    cumulativeGpa: 1.82,
    debtCredits: 12,
    reason: "Số tín chỉ không đạt vượt quá quy định học kỳ",
    notifiedAt: null,
  },
];
