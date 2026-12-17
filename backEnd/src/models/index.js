import sequelize from "../config/database.js";
import Permission from "./Permission.js";
import RolePermission from "./RolePermission.js";
import User from "./User.js";
import AuditLog from "./AuditLog.js";
import Major from "./Major.js";
import Semester from "./Semester.js";
import Lecturer from "./Lecturer.js";
import ClassRoom from "./ClassRoom.js";
import Subject from "./Subject.js";
import Student from "./Student.js";
import Grade from "./Grade.js";
import Timetable from "./Timetable.js";
import Attendance from "./Attendance.js";
import Exam from "./Exam.js";
import GraduationStandard from "./GraduationStandard.js";
import AcademicWarning from "./AcademicWarning.js";
import StudentRequest from "./StudentRequest.js";
import Thesis from "./Thesis.js";
import Internship from "./Internship.js";
import ScientificResearch from "./ScientificResearch.js";
import Tuition from "./Tuition.js";
import Scholarship from "./Scholarship.js";
import Event from "./Event.js";
import EventRegistration from "./EventRegistration.js";
import Notification from "./Notification.js";
import AlumniSurvey from "./AlumniSurvey.js";
import EmailDomain from "./EmailDomain.js";
import SystemSetting from "./SystemSetting.js";
import AppInfo from "./AppInfo.js";

// ================= KHAI BÁO QUAN HỆ (ASSOCIATIONS & FOREIGN KEYS) =================

// RBAC: Permission <-> RolePermission
Permission.hasMany(RolePermission, { foreignKey: "permissionKey", sourceKey: "key", onDelete: "CASCADE" });
RolePermission.belongsTo(Permission, { foreignKey: "permissionKey", targetKey: "key", as: "permission" });

// Users <-> Lecturer / Student (1-1 tổng hợp tài khoản GV & SV Khoa; xóa GV/SV tự xóa tài khoản)
Lecturer.hasOne(User, { foreignKey: "lecturerId", as: "account", onDelete: "CASCADE" });
User.belongsTo(Lecturer, { foreignKey: "lecturerId", as: "lecturer" });

Student.hasOne(User, { foreignKey: "studentId", as: "account", onDelete: "CASCADE" });
User.belongsTo(Student, { foreignKey: "studentId", as: "student" });

User.hasMany(AuditLog, { foreignKey: "actorUserId", onDelete: "SET NULL" });
AuditLog.belongsTo(User, { foreignKey: "actorUserId", as: "actor" });

User.hasMany(Notification, { foreignKey: "recipientUserId", as: "receivedNotifications", onDelete: "CASCADE" });
Notification.belongsTo(User, { foreignKey: "recipientUserId", as: "recipient" });

User.hasMany(Notification, { foreignKey: "senderUserId", as: "sentNotifications", onDelete: "SET NULL" });
Notification.belongsTo(User, { foreignKey: "senderUserId", as: "sender" });

// Master Data: Major <-> ClassRoom / Subject
Major.hasMany(ClassRoom, { foreignKey: "majorId", as: "classes" });
ClassRoom.belongsTo(Major, { foreignKey: "majorId", as: "major" });

Major.hasMany(Subject, { foreignKey: "majorId", as: "subjects" });
Subject.belongsTo(Major, { foreignKey: "majorId", as: "major" });

Lecturer.hasMany(ClassRoom, { foreignKey: "advisorId", as: "advisedClasses", onDelete: "SET NULL" });
ClassRoom.belongsTo(Lecturer, { foreignKey: "advisorId", as: "advisor" });

// Students <-> ClassRoom
ClassRoom.hasMany(Student, { foreignKey: "classId", as: "students" });
Student.belongsTo(ClassRoom, { foreignKey: "classId", as: "classRoom" });

// Grades <-> Student / Subject / Semester
Student.hasMany(Grade, { foreignKey: "studentId", as: "grades", onDelete: "CASCADE" });
Grade.belongsTo(Student, { foreignKey: "studentId", as: "student" });

Subject.hasMany(Grade, { foreignKey: "subjectId" });
Grade.belongsTo(Subject, { foreignKey: "subjectId", as: "subject" });

Semester.hasMany(Grade, { foreignKey: "semesterId" });
Grade.belongsTo(Semester, { foreignKey: "semesterId", as: "semester" });

// Graduation Standards <-> Student
Student.hasMany(GraduationStandard, { foreignKey: "studentId", as: "graduationStandards", onDelete: "CASCADE" });
GraduationStandard.belongsTo(Student, { foreignKey: "studentId", as: "student" });

// Timetables <-> ClassRoom / Subject / Lecturer / Semester
ClassRoom.hasMany(Timetable, { foreignKey: "classId", onDelete: "CASCADE" });
Timetable.belongsTo(ClassRoom, { foreignKey: "classId", as: "classRoom" });

Subject.hasMany(Timetable, { foreignKey: "subjectId" });
Timetable.belongsTo(Subject, { foreignKey: "subjectId", as: "subject" });

Lecturer.hasMany(Timetable, { foreignKey: "lecturerId", onDelete: "SET NULL" });
Timetable.belongsTo(Lecturer, { foreignKey: "lecturerId", as: "lecturer" });

Semester.hasMany(Timetable, { foreignKey: "semesterId" });
Timetable.belongsTo(Semester, { foreignKey: "semesterId", as: "semester" });

// Attendances <-> Timetable / Student / Lecturer / User
Timetable.hasMany(Attendance, { foreignKey: "timetableId", onDelete: "CASCADE" });
Attendance.belongsTo(Timetable, { foreignKey: "timetableId", as: "timetable" });

Student.hasMany(Attendance, { foreignKey: "studentId", onDelete: "CASCADE" });
Attendance.belongsTo(Student, { foreignKey: "studentId", as: "student" });

Lecturer.hasMany(Attendance, { foreignKey: "recordedBy", onDelete: "SET NULL" });
Attendance.belongsTo(Lecturer, { foreignKey: "recordedBy", as: "recorderLecturer" });

User.hasMany(Attendance, { foreignKey: "recordedByUserId", onDelete: "SET NULL" });
Attendance.belongsTo(User, { foreignKey: "recordedByUserId", as: "recorderUser" });

// Exams <-> Subject / Semester / ClassRoom
Subject.hasMany(Exam, { foreignKey: "subjectId" });
Exam.belongsTo(Subject, { foreignKey: "subjectId", as: "subject" });

Semester.hasMany(Exam, { foreignKey: "semesterId" });
Exam.belongsTo(Semester, { foreignKey: "semesterId", as: "semester" });

ClassRoom.hasMany(Exam, { foreignKey: "classId", onDelete: "CASCADE" });
Exam.belongsTo(ClassRoom, { foreignKey: "classId", as: "classRoom" });

// Academic Warnings <-> Student / Semester
Student.hasMany(AcademicWarning, { foreignKey: "studentId", onDelete: "CASCADE" });
AcademicWarning.belongsTo(Student, { foreignKey: "studentId", as: "student" });

Semester.hasMany(AcademicWarning, { foreignKey: "semesterId" });
AcademicWarning.belongsTo(Semester, { foreignKey: "semesterId", as: "semester" });

// Student Requests <-> Student / Lecturer / User
Student.hasMany(StudentRequest, { foreignKey: "studentId", onDelete: "CASCADE" });
StudentRequest.belongsTo(Student, { foreignKey: "studentId", as: "student" });

Lecturer.hasMany(StudentRequest, { foreignKey: "reviewerId", onDelete: "SET NULL" });
StudentRequest.belongsTo(Lecturer, { foreignKey: "reviewerId", as: "reviewer" });

User.hasMany(StudentRequest, { foreignKey: "reviewerUserId", onDelete: "SET NULL" });
StudentRequest.belongsTo(User, { foreignKey: "reviewerUserId", as: "reviewerUser" });

// Theses <-> Student / Lecturer / Semester
Student.hasMany(Thesis, { foreignKey: "studentId", onDelete: "CASCADE" });
Thesis.belongsTo(Student, { foreignKey: "studentId", as: "student" });

Lecturer.hasMany(Thesis, { foreignKey: "mentorId", onDelete: "SET NULL" });
Thesis.belongsTo(Lecturer, { foreignKey: "mentorId", as: "mentor" });

Semester.hasMany(Thesis, { foreignKey: "semesterId" });
Thesis.belongsTo(Semester, { foreignKey: "semesterId", as: "semester" });

// Internships <-> Student / Lecturer / Semester
Student.hasMany(Internship, { foreignKey: "studentId", onDelete: "CASCADE" });
Internship.belongsTo(Student, { foreignKey: "studentId", as: "student" });

Lecturer.hasMany(Internship, { foreignKey: "supervisorId", onDelete: "SET NULL" });
Internship.belongsTo(Lecturer, { foreignKey: "supervisorId", as: "supervisor" });

Semester.hasMany(Internship, { foreignKey: "semesterId" });
Internship.belongsTo(Semester, { foreignKey: "semesterId", as: "semester" });

// Scientific Research <-> Student / Lecturer
Student.hasMany(ScientificResearch, { foreignKey: "leadStudentId", onDelete: "CASCADE" });
ScientificResearch.belongsTo(Student, { foreignKey: "leadStudentId", as: "leadStudent" });

Lecturer.hasMany(ScientificResearch, { foreignKey: "mentorId", onDelete: "SET NULL" });
ScientificResearch.belongsTo(Lecturer, { foreignKey: "mentorId", as: "mentor" });

// Tuitions & Scholarships <-> Student / Semester
Student.hasMany(Tuition, { foreignKey: "studentId", as: "tuitions", onDelete: "CASCADE" });
Tuition.belongsTo(Student, { foreignKey: "studentId", as: "student" });

Semester.hasMany(Tuition, { foreignKey: "semesterId" });
Tuition.belongsTo(Semester, { foreignKey: "semesterId", as: "semester" });

Student.hasMany(Scholarship, { foreignKey: "studentId", as: "scholarships", onDelete: "CASCADE" });
Scholarship.belongsTo(Student, { foreignKey: "studentId", as: "student" });

Semester.hasMany(Scholarship, { foreignKey: "semesterId" });
Scholarship.belongsTo(Semester, { foreignKey: "semesterId", as: "semester" });

// Events & Registrations <-> Semester / Student
Semester.hasMany(Event, { foreignKey: "semesterId" });
Event.belongsTo(Semester, { foreignKey: "semesterId", as: "semester" });

Event.hasMany(EventRegistration, { foreignKey: "eventId", as: "registrations", onDelete: "CASCADE" });
EventRegistration.belongsTo(Event, { foreignKey: "eventId", as: "event" });

Student.hasMany(EventRegistration, { foreignKey: "studentId", as: "eventRegistrations", onDelete: "CASCADE" });
EventRegistration.belongsTo(Student, { foreignKey: "studentId", as: "student" });

// Alumni Surveys <-> Semester
Semester.hasMany(AlumniSurvey, { foreignKey: "semesterId" });
AlumniSurvey.belongsTo(Semester, { foreignKey: "semesterId", as: "semester" });

export {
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
};
