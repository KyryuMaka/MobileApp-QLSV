// Table: tuitions (Công nợ & tình trạng học phí theo học kỳ)
// PK: id | FK: studentId -> students.id, semesterId -> semesters.id
export const TUITIONS_TABLE = [
  { id: "tui1", studentId: "stu1", semesterId: "sem1", totalFee: 11500000, paidAmount: 11500000, status: "paid", lastRemindedAt: null },
  { id: "tui2", studentId: "stu2", semesterId: "sem1", totalFee: 11500000, paidAmount: 11500000, status: "paid", lastRemindedAt: null },
  { id: "tui3", studentId: "stu3", semesterId: "sem1", totalFee: 11500000, paidAmount: 0, status: "unpaid", lastRemindedAt: null },
  { id: "tui4", studentId: "stu4", semesterId: "sem1", totalFee: 11500000, paidAmount: 11500000, status: "paid", lastRemindedAt: null },
  { id: "tui5", studentId: "stu5", semesterId: "sem1", totalFee: 11500000, paidAmount: 3300000, status: "unpaid", lastRemindedAt: null },
  { id: "tui6", studentId: "stu6", semesterId: "sem1", totalFee: 11500000, paidAmount: 11500000, status: "paid", lastRemindedAt: null },

  // Dữ liệu mẫu cho HK2-2026 để màn Analytics đổi học kỳ có biến động thật
  { id: "tui7", studentId: "stu1", semesterId: "sem2", totalFee: 12000000, paidAmount: 12000000, status: "paid", lastRemindedAt: null },
  { id: "tui8", studentId: "stu2", semesterId: "sem2", totalFee: 12000000, paidAmount: 12000000, status: "paid", lastRemindedAt: null },
  { id: "tui9", studentId: "stu3", semesterId: "sem2", totalFee: 12000000, paidAmount: 6000000, status: "unpaid", lastRemindedAt: null },
  { id: "tui10", studentId: "stu4", semesterId: "sem2", totalFee: 12000000, paidAmount: 12000000, status: "paid", lastRemindedAt: null },
  { id: "tui11", studentId: "stu5", semesterId: "sem2", totalFee: 12000000, paidAmount: 12000000, status: "paid", lastRemindedAt: null },
  { id: "tui12", studentId: "stu6", semesterId: "sem2", totalFee: 12000000, paidAmount: 0, status: "unpaid", lastRemindedAt: null },
];
