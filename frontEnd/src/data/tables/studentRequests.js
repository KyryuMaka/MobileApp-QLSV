// Table: student_requests (Đơn từ học vụ của sinh viên)
// PK: id | FK: studentId -> students.id, reviewerId -> lecturers.id, reviewerUserId -> users.id
export const STUDENT_REQUESTS_TABLE = [
  {
    id: "rq1",
    studentId: "stu3",
    type: "Đơn xin hoãn thi cuối kỳ",
    reason: "Gặp vấn đề sức khỏe có giấy xác nhận bệnh viện",
    submittedDate: "2026-11-02",
    status: "pending", // pending | approved | rejected
    reviewerId: null,
    reviewerUserId: null,
  },
  {
    id: "rq2",
    studentId: "stu1",
    type: "Giấy xác nhận sinh viên (Vay vốn)",
    reason: "Bổ sung hồ sơ ngân hàng chính sách xã hội",
    submittedDate: "2026-11-05",
    status: "approved",
    reviewerId: "lec1",
    reviewerUserId: "usr1",
  },
  {
    id: "rq3",
    studentId: "stu2",
    type: "Đơn xin cấp lại thẻ sinh viên",
    reason: "Làm mất thẻ trên tuyến xe bus trường",
    submittedDate: "2026-11-06",
    status: "pending",
    reviewerId: null,
    reviewerUserId: null,
  },
];
