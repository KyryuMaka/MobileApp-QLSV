// Table: notifications (Hộp thư thông báo hệ thống & học vụ)
// PK: id | FK: recipientUserId -> users.id (null = toàn khoa), senderUserId -> users.id
export const NOTIFICATIONS_TABLE = [
  {
    id: "ntf1",
    recipientUserId: null, // Gửi toàn Khoa
    senderUserId: "usr1",
    type: "general", // general | exam | academic_warning | tuition | request
    title: "Lịch thi cuối kỳ HK1-2026 đã được công bố",
    body: "Sinh viên toàn Khoa CNTT vui lòng kiểm tra lịch thi và phòng thi tại mục Lịch Thi Học Kỳ trước ngày 20/12/2026.",
    isRead: false,
    createdAt: "2026-12-10T08:30:00",
  },
  {
    id: "ntf2",
    recipientUserId: "usr3", // SV001
    senderUserId: "usr1",
    type: "request",
    title: "Đơn xin giấy xác nhận sinh viên đã được duyệt",
    body: "Giấy xác nhận sinh viên (Vay vốn) của bạn đã được Ban Chủ Nhiệm Khoa phê duyệt. Vui lòng nhận bản gốc tại Văn phòng Khoa.",
    isRead: false,
    createdAt: "2026-11-06T14:15:00",
  },
  {
    id: "ntf3",
    recipientUserId: "usr3", // SV001
    senderUserId: "usr2",
    type: "general",
    title: "Nhắc lịch bảo vệ Khóa luận tốt nghiệp",
    body: "Hội đồng bảo vệ KLTN phòng A3-204 diễn ra ngày 15/12/2026. Sinh viên nộp quyển báo cáo bản mềm trước 3 ngày.",
    isRead: true,
    createdAt: "2026-12-08T09:00:00",
  },
  {
    id: "ntf4",
    recipientUserId: "usr4", // SV002
    senderUserId: "usr2",
    type: "exam",
    title: "Lưu ý lịch thi Phân tích Nghiệp vụ (BA)",
    body: "Sinh viên lớp 21KTP01 mang theo thẻ sinh viên điện tử hoặc CCCD khi vào phòng thi A1-102.",
    isRead: false,
    createdAt: "2026-12-12T10:00:00",
  },
];
