import bcrypt from "bcryptjs";
import { ensureDatabaseExists } from "../config/database.js";
import {
  sequelize,
  Permission,
  RolePermission,
  User,
  AuditLog,
  Major,
  Semester,
  Lecturer,
  ClassRoom,
  Subject,
  Student,
  Grade,
  Timetable,
  Attendance,
  Exam,
  GraduationStandard,
  AcademicWarning,
  StudentRequest,
  Thesis,
  Internship,
  ScientificResearch,
  Tuition,
  Scholarship,
  Event,
  EventRegistration,
  Notification,
  AlumniSurvey,
  EmailDomain,
  SystemSetting,
  AppInfo,
} from "../models/index.js";

// Đọc trực tiếp dữ liệu mẫu chuẩn từ 26 bảng tĩnh ở frontEnd/src/data/tables/
import * as TABLES from "../../../frontEnd/src/data/tables/index.js";

const runSeed = async () => {
  try {
    console.log("1. Kiểm tra & tạo database qlsv_db trên MySQL (XAMPP)...");
    await ensureDatabaseExists();
    await sequelize.authenticate();

    console.log("2. Làm mới cấu trúc 26 bảng (FORCE SYNC)...");
    await sequelize.query("SET FOREIGN_KEY_CHECKS = 0");
    await sequelize.sync({ force: true });
    await sequelize.query("SET FOREIGN_KEY_CHECKS = 1");

    console.log("3. Nạp dữ liệu mẫu 26 bảng (mã hóa mật khẩu bằng bcrypt)...");
    await Permission.bulkCreate(TABLES.PERMISSIONS_TABLE);
    await RolePermission.bulkCreate(TABLES.ROLE_PERMISSIONS_TABLE);
    await Major.bulkCreate(TABLES.MAJORS_TABLE);
    await Semester.bulkCreate(TABLES.SEMESTERS_TABLE);
    await Lecturer.bulkCreate(TABLES.LECTURERS_TABLE);
    await ClassRoom.bulkCreate(TABLES.CLASSES_TABLE);
    await Subject.bulkCreate(TABLES.SUBJECTS_TABLE);
    await Student.bulkCreate(TABLES.STUDENTS_TABLE);

    // Hash mật khẩu mặc định ("123") cho bảng users
    const hashedUsers = await Promise.all(
      TABLES.USERS_TABLE.map(async (u) => ({
        ...u,
        password: await bcrypt.hash(u.password, 10),
      }))
    );
    await User.bulkCreate(hashedUsers);
    await AuditLog.bulkCreate(TABLES.AUDIT_LOGS_TABLE);

    await Grade.bulkCreate(TABLES.GRADES_TABLE);
    await GraduationStandard.bulkCreate(TABLES.GRADUATION_STANDARDS_TABLE);
    await Timetable.bulkCreate(TABLES.TIMETABLES_TABLE);
    await Attendance.bulkCreate(TABLES.ATTENDANCES_TABLE);
    await Exam.bulkCreate(TABLES.EXAMS_TABLE);

    await AcademicWarning.bulkCreate(TABLES.ACADEMIC_WARNINGS_TABLE);
    await StudentRequest.bulkCreate(TABLES.STUDENT_REQUESTS_TABLE);
    await Thesis.bulkCreate(TABLES.THESES_TABLE);
    await Internship.bulkCreate(TABLES.INTERNSHIPS_TABLE);
    await ScientificResearch.bulkCreate(TABLES.SCIENTIFIC_RESEARCH_TABLE);
    await Tuition.bulkCreate(TABLES.TUITIONS_TABLE);
    await Scholarship.bulkCreate(TABLES.SCHOLARSHIPS_TABLE);
    await Event.bulkCreate(TABLES.EVENTS_TABLE);
    await EventRegistration.bulkCreate(TABLES.EVENT_REGISTRATIONS_TABLE);
    await Notification.bulkCreate(TABLES.NOTIFICATIONS_TABLE);
    await AlumniSurvey.bulkCreate(TABLES.ALUMNI_SURVEYS_TABLE);
    await EmailDomain.bulkCreate(TABLES.EMAIL_DOMAINS_TABLE);
    await SystemSetting.bulkCreate(TABLES.SYSTEM_SETTINGS_TABLE);
    await AppInfo.bulkCreate(TABLES.APP_INFO_TABLE);

    console.log("Hoàn tất nạp dữ liệu mẫu cho 29/29 bảng MySQL!");
    process.exit(0);
  } catch (err) {
    console.error("Lỗi khi seed dữ liệu:", err);
    process.exit(1);
  }
};

runSeed();
