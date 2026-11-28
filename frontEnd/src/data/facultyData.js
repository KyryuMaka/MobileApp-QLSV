// 1. Danh mục Lớp sinh hoạt thuộc Khoa
export const CLASSES_LIST = [
  {
    id: "c1",
    className: "20DTH01",
    major: "Công nghệ thông tin",
    advisor: "ThS. Hoàng Minh",
    totalStudents: 45,
  },
  {
    id: "c2",
    className: "21KTP01",
    major: "Kỹ thuật phần mềm",
    advisor: "TS. Nguyễn Thị Hà",
    totalStudents: 42,
  },
  {
    id: "c3",
    className: "22HTTT1",
    major: "Hệ thống thông tin",
    advisor: "ThS. Lê Tuấn Anh",
    totalStudents: 48,
  },
];

// 2. Danh sách Đề tài Khóa luận & Đồ án tốt nghiệp (KLTN)
export const THESIS_PROJECTS = [
  {
    id: "tp1",
    title: "Xây dựng hệ thống nhận diện khuôn mặt điểm danh sinh viên",
    studentName: "Nguyễn Văn An",
    studentCode: "SV001",
    mentor: "TS. Nguyễn Thị Hà",
    status: "in_progress", // in_progress | defended
    defenseDate: "2026-12-15",
    councilRoom: "A3-204",
    score: null,
  },
  {
    id: "tp2",
    title: "Ứng dụng AI phân loại rác thải tự động",
    studentName: "Trần Thị Bích",
    studentCode: "SV002",
    mentor: "ThS. Hoàng Minh",
    status: "defended",
    defenseDate: "2026-06-20",
    councilRoom: "B1-102",
    score: 9.2,
  },
  {
    id: "tp3",
    title: "Nghiên cứu kiến trúc Microservices cho hệ thống E-commerce",
    studentName: "Đỗ Quốc Việt",
    studentCode: "SV004",
    mentor: "TS. Trần Văn Nam",
    status: "in_progress",
    defenseDate: "2026-12-18",
    councilRoom: "A3-205",
    score: null,
  },
];

// 3. Danh sách Sinh viên bị Cảnh báo học vụ
export const ACADEMIC_WARNINGS = [
  {
    id: "w1",
    studentCode: "SV003",
    fullName: "Lê Hoàng Long",
    className: "20DTH01",
    warningLevel: 2, // Mức 1, 2, 3 (Mức 3: Xét buộc thôi học)
    cumulativeGpa: 1.45,
    debtCredits: 16,
    reason: "GPA liên tiếp 2 học kỳ dưới 1.5",
  },
  {
    id: "w2",
    studentCode: "SV006",
    fullName: "Vũ Đình Trọng",
    className: "21KTP01",
    warningLevel: 1,
    cumulativeGpa: 1.82,
    debtCredits: 12,
    reason: "Số tín chỉ không đạt vượt quá quy định học kỳ",
  },
];

// 4. Quản lý Thực tập Doanh nghiệp (OJT)
export const INTERNSHIPS = [
  {
    id: "in1",
    studentName: "Nguyễn Văn An",
    studentCode: "SV001",
    company: "FPT Software",
    position: "NodeJS / React Native Intern",
    companyMentor: "Anh Trần Tuấn (Tech Lead)",
    facultySupervisor: "ThS. Hoàng Minh",
    status: "ongoing", // ongoing | completed
    midtermScore: 8.5,
    finalScore: null,
  },
  {
    id: "in2",
    studentName: "Trần Thị Bích",
    studentCode: "SV002",
    company: "VNG Corporation",
    position: "Business Analyst Intern",
    companyMentor: "Chị Lan Hương (Senior PM)",
    facultySupervisor: "TS. Nguyễn Thị Hà",
    status: "completed",
    midtermScore: 9.0,
    finalScore: 9.5,
  },
  {
    id: "in3",
    studentName: "Lê Hoàng Long",
    studentCode: "SV003",
    company: "Viettel Solutions",
    position: "Frontend Web Developer",
    companyMentor: "Anh Phạm Quang",
    facultySupervisor: "ThS. Lê Tuấn Anh",
    status: "ongoing",
    midtermScore: 7.0,
    finalScore: null,
  },
];

// 5. Yêu cầu & Đơn từ Trực tuyến của Sinh viên
export const STUDENT_REQUESTS = [
  {
    id: "rq1",
    studentName: "Lê Hoàng Long",
    studentCode: "SV003",
    type: "Đơn xin hoãn thi cuối kỳ",
    reason: "Gặp vấn đề sức khỏe có giấy xác nhận bệnh viện",
    submittedDate: "2026-11-02",
    status: "pending", // pending | approved | rejected
  },
  {
    id: "rq2",
    studentName: "Nguyễn Văn An",
    studentCode: "SV001",
    type: "Giấy xác nhận sinh viên (Vay vốn)",
    reason: "Bổ sung hồ sơ ngân hàng chính sách xã hội",
    submittedDate: "2026-11-05",
    status: "approved",
  },
  {
    id: "rq3",
    studentName: "Trần Thị Bích",
    studentCode: "SV002",
    type: "Đơn xin cấp lại thẻ sinh viên",
    reason: "Làm mất thẻ trên tuyến xe bus trường",
    submittedDate: "2026-11-06",
    status: "pending",
  },
];

// 6. Sự kiện Khoa & Điểm danh Rèn luyện (ĐRL)
export const FACULTY_EVENTS = [
  {
    id: "ev1",
    title: "Talkshow: Xu hướng Cloud Computing & AI 2026",
    speaker: "Google Developer Expert",
    date: "2026-11-20 08:30",
    location: "Hội trường A",
    points: 5,
    registeredCount: 142,
  },
  {
    id: "ev2",
    title: "Ngày hội Phỏng vấn Tuyển dụng Khoa CNTT",
    speaker: "Doanh nghiệp đối tác",
    date: "2026-12-05 08:00",
    location: "Sảnh B",
    points: 10,
    registeredCount: 260,
  },
  {
    id: "ev3",
    title: "Workshop: Kỹ năng viết CV và Phỏng vấn ngành Tech",
    speaker: "HR Manager - VNG",
    date: "2026-12-12 14:00",
    location: "Phòng Hội thảo C201",
    points: 5,
    registeredCount: 95,
  },
];

// 7. Học phí & Học bổng
export const TUITION_AND_SCHOLARSHIPS = [
  {
    id: "ts1",
    studentName: "Nguyễn Văn An",
    studentCode: "SV001",
    className: "20DTH01",
    tuitionStatus: "paid", // paid | unpaid | deferred
    tuitionDebt: 0,
    scholarship: "Học bổng Khuyến khích Khá (100% học phí)",
  },
  {
    id: "ts2",
    studentName: "Trần Thị Bích",
    studentCode: "SV002",
    className: "21KTP01",
    tuitionStatus: "paid",
    tuitionDebt: 0,
    scholarship: "Học bổng Doanh nghiệp FPT (15.000.000 VNĐ)",
  },
  {
    id: "ts3",
    studentName: "Lê Hoàng Long",
    studentCode: "SV003",
    className: "20DTH01",
    tuitionStatus: "unpaid",
    tuitionDebt: 11500000,
    scholarship: null,
  },
  {
    id: "ts4",
    studentName: "Phạm Quốc Bảo",
    studentCode: "SV005",
    className: "20DTH01",
    tuitionStatus: "unpaid",
    tuitionDebt: 8200000,
    scholarship: null,
  },
];

// 8. Nghiên cứu Khoa học (NCKH) & Cuộc thi học thuật
export const SCIENTIFIC_RESEARCH = [
  {
    id: "sr1",
    title: "Nghiên cứu mô hình LLM ứng dụng trong cố vấn học tập",
    leadStudent: "Nguyễn Văn An",
    studentCode: "SV001",
    mentor: "TS. Nguyễn Thị Hà",
    award: "Giải Nhì NCKH Cấp Trường 2026",
    status: "approved", // reviewing | approved | finished
  },
  {
    id: "sr2",
    title: "Ứng dụng IoT giám sát độ ẩm đất trong nông nghiệp thông minh",
    leadStudent: "Phạm Quốc Bảo",
    studentCode: "SV005",
    mentor: "ThS. Hoàng Minh",
    award: "Chưa nghiệm thu",
    status: "reviewing",
  },
  {
    id: "sr3",
    title: "Xây dựng hệ thống Blockchain truy xuất nguồn gốc nông sản",
    leadStudent: "Trần Thị Bích",
    studentCode: "SV002",
    mentor: "TS. Trần Văn Nam",
    award: "Giải Khuyến Khích Hackathon 2026",
    status: "finished",
  },
];

// 9. Thống kê Cựu sinh viên & Việc làm
export const ALUMNI_STATS = {
  employedRightField: 78, // % việc làm đúng chuyên ngành
  employedOtherField: 14, // % làm trái ngành
  postGraduate: 8,        // % học tiếp Thạc sĩ/Tiến sĩ
};  

// Dữ liệu Thời khóa biểu / Lịch học
export const TIMETABLE_DATA = [
  {
    id: "tt1",
    studentCode: "SV001",
    dayOfWeek: 2, // 2: Thứ Hai, 3: Thứ Ba, ..., 7: Thứ Bảy, 8: Chủ Nhật
    subjectName: "Lập trình Di động nâng cao",
    room: "A2-301",
    time: "07:30 - 11:00",
    session: "morning", // morning | afternoon
    lecturer: "ThS. Hoàng Minh",
    type: "offline", // offline | online
    classGroup: "20DTH01",
  },
  {
    id: "tt2",
    studentCode: "SV001",
    dayOfWeek: 2,
    subjectName: "Kiến trúc Phần mềm",
    room: "B1-205",
    time: "13:00 - 16:30",
    session: "afternoon",
    lecturer: "TS. Nguyễn Thị Hà",
    type: "offline",
    classGroup: "20DTH01",
  },
  {
    id: "tt3",
    studentCode: "SV001",
    dayOfWeek: 3,
    subjectName: "An toàn & Bảo mật Hệ thống",
    room: "Google Meet",
    time: "08:00 - 11:30",
    session: "morning",
    lecturer: "TS. Trần Văn Nam",
    type: "online",
    classGroup: "20DTH01",
  },
  {
    id: "tt4",
    studentCode: "SV001",
    dayOfWeek: 5,
    subjectName: "Đồ án Chuyên ngành CNTT",
    room: "Lab 04 - Nhà C",
    time: "07:30 - 11:00",
    session: "morning",
    lecturer: "ThS. Hoàng Minh",
    type: "offline",
    classGroup: "20DTH01",
  },
  {
    id: "tt5",
    studentCode: "SV002",
    dayOfWeek: 2,
    subjectName: "Phân tích Nghiệp vụ (BA)",
    room: "A1-102",
    time: "08:00 - 11:30",
    session: "morning",
    lecturer: "ThS. Lê Tuấn Anh",
    type: "offline",
    classGroup: "21KTP01",
  },
];