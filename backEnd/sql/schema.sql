-- =====================================================================
-- MobileApp-QLSV — MySQL Schema (26 bảng chuẩn quan hệ, tương thích XAMPP)
-- Charset: utf8mb4_unicode_ci
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `qlsv_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `qlsv_db`;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Hệ thống & RBAC
CREATE TABLE IF NOT EXISTS `permissions` (
  `key` VARCHAR(64) NOT NULL,
  `label` VARCHAR(150) NOT NULL,
  `group_name` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `role_permissions` (
  `id` VARCHAR(64) NOT NULL,
  `role` ENUM('super_admin','admin','lecturer','student') NOT NULL,
  `permission_key` VARCHAR(64) NOT NULL,
  `allowed` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_role_permission` (`role`, `permission_key`),
  CONSTRAINT `fk_rp_permission` FOREIGN KEY (`permission_key`) REFERENCES `permissions`(`key`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Danh mục nền (Master Data)
CREATE TABLE IF NOT EXISTS `majors` (
  `id` VARCHAR(64) NOT NULL,
  `code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_majors_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `semesters` (
  `id` VARCHAR(64) NOT NULL,
  `code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `is_current` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_semesters_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lecturers` (
  `id` VARCHAR(64) NOT NULL,
  `lecturer_code` VARCHAR(32) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `degree` VARCHAR(32) NOT NULL DEFAULT 'ThS.',
  `title` VARCHAR(80) NOT NULL DEFAULT 'Giảng viên',
  `email` VARCHAR(120) NULL,
  `phone` VARCHAR(32) NULL,
  `avatar` VARCHAR(500) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_lecturers_code` (`lecturer_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `classes` (
  `id` VARCHAR(64) NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `course_year` VARCHAR(64) NOT NULL,
  `major_id` VARCHAR(64) NOT NULL,
  `advisor_id` VARCHAR(64) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_classes_name` (`class_name`),
  CONSTRAINT `fk_classes_major` FOREIGN KEY (`major_id`) REFERENCES `majors`(`id`),
  CONSTRAINT `fk_classes_advisor` FOREIGN KEY (`advisor_id`) REFERENCES `lecturers`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `subjects` (
  `id` VARCHAR(64) NOT NULL,
  `subject_code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `credits` INT NOT NULL DEFAULT 3,
  `major_id` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_subjects_code` (`subject_code`),
  CONSTRAINT `fk_subjects_major` FOREIGN KEY (`major_id`) REFERENCES `majors`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Sinh viên & Tài khoản
CREATE TABLE IF NOT EXISTS `students` (
  `id` VARCHAR(64) NOT NULL,
  `student_code` VARCHAR(32) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `gender` VARCHAR(16) NOT NULL DEFAULT 'Nam',
  `dob` DATE NULL,
  `email` VARCHAR(120) NULL,
  `phone` VARCHAR(32) NULL,
  `address` VARCHAR(255) NULL,
  `class_id` VARCHAR(64) NOT NULL,
  `status` ENUM('active','on_leave','graduated') NOT NULL DEFAULT 'active',
  `avatar` LONGTEXT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_students_code` (`student_code`),
  CONSTRAINT `fk_students_class` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL,
  `username` VARCHAR(64) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('super_admin','admin','lecturer','student') NOT NULL DEFAULT 'student',
  `lecturer_id` VARCHAR(64) NULL,
  `student_id` VARCHAR(64) NULL,
  `display_name` VARCHAR(120) NULL,
  `avatar` VARCHAR(500) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  UNIQUE KEY `uq_users_lecturer` (`lecturer_id`),
  UNIQUE KEY `uq_users_student` (`student_id`),
  CONSTRAINT `fk_users_lecturer` FOREIGN KEY (`lecturer_id`) REFERENCES `lecturers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_users_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` VARCHAR(64) NOT NULL,
  `actor_user_id` VARCHAR(64) NULL,
  `action` VARCHAR(64) NOT NULL,
  `target_type` VARCHAR(64) NOT NULL,
  `target_id` VARCHAR(64) NULL,
  `detail` TEXT NOT NULL,
  `created_at` VARCHAR(32) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Học tập cốt lõi
CREATE TABLE IF NOT EXISTS `grades` (
  `id` VARCHAR(64) NOT NULL,
  `student_id` VARCHAR(64) NOT NULL,
  `subject_id` VARCHAR(64) NOT NULL,
  `semester_id` VARCHAR(64) NOT NULL,
  `score` FLOAT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_grade_stu_sub_sem` (`student_id`, `subject_id`, `semester_id`),
  CONSTRAINT `fk_grades_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_grades_subject` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`),
  CONSTRAINT `fk_grades_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `graduation_standards` (
  `id` VARCHAR(64) NOT NULL,
  `student_id` VARCHAR(64) NOT NULL,
  `category` VARCHAR(32) NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `detail` VARCHAR(255) NULL DEFAULT '',
  `status` ENUM('passed','pending') NOT NULL DEFAULT 'pending',
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_gs_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `timetables` (
  `id` VARCHAR(64) NOT NULL,
  `class_id` VARCHAR(64) NOT NULL,
  `subject_id` VARCHAR(64) NOT NULL,
  `lecturer_id` VARCHAR(64) NULL,
  `semester_id` VARCHAR(64) NOT NULL,
  `day_of_week` INT NOT NULL,
  `start_time` VARCHAR(10) NOT NULL,
  `end_time` VARCHAR(10) NOT NULL,
  `session` ENUM('morning','afternoon','evening') NOT NULL DEFAULT 'morning',
  `room` VARCHAR(100) NOT NULL,
  `type` ENUM('offline','online') NOT NULL DEFAULT 'offline',
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_tt_class` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tt_subject` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`),
  CONSTRAINT `fk_tt_lecturer` FOREIGN KEY (`lecturer_id`) REFERENCES `lecturers`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_tt_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `attendances` (
  `id` VARCHAR(64) NOT NULL,
  `timetable_id` VARCHAR(64) NOT NULL,
  `student_id` VARCHAR(64) NOT NULL,
  `session_date` DATE NOT NULL,
  `status` ENUM('present','late','absent') NOT NULL DEFAULT 'present',
  `note` VARCHAR(255) NULL DEFAULT '',
  `recorded_by` VARCHAR(64) NULL,
  `recorded_by_user_id` VARCHAR(64) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_att_slot_stu_date` (`timetable_id`, `student_id`, `session_date`),
  CONSTRAINT `fk_att_timetable` FOREIGN KEY (`timetable_id`) REFERENCES `timetables`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_att_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_att_lecturer` FOREIGN KEY (`recorded_by`) REFERENCES `lecturers`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_att_user` FOREIGN KEY (`recorded_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `exams` (
  `id` VARCHAR(64) NOT NULL,
  `subject_id` VARCHAR(64) NOT NULL,
  `semester_id` VARCHAR(64) NOT NULL,
  `class_id` VARCHAR(64) NOT NULL,
  `exam_date` DATE NOT NULL,
  `start_time` VARCHAR(10) NOT NULL,
  `end_time` VARCHAR(10) NOT NULL,
  `room` VARCHAR(100) NOT NULL,
  `exam_type` ENUM('midterm','final') NOT NULL DEFAULT 'final',
  `format` VARCHAR(120) NOT NULL DEFAULT 'Tự luận',
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_exams_subject` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`),
  CONSTRAINT `fk_exams_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`),
  CONSTRAINT `fk_exams_class` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Nghiệp vụ Khoa & Tương tác
CREATE TABLE IF NOT EXISTS `academic_warnings` (
  `id` VARCHAR(64) NOT NULL,
  `student_id` VARCHAR(64) NOT NULL,
  `semester_id` VARCHAR(64) NOT NULL,
  `warning_level` INT NOT NULL DEFAULT 1,
  `cumulative_gpa` FLOAT NOT NULL DEFAULT 0,
  `debt_credits` INT NOT NULL DEFAULT 0,
  `reason` TEXT NOT NULL,
  `notified_at` DATE NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_warn_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_warn_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `student_requests` (
  `id` VARCHAR(64) NOT NULL,
  `student_id` VARCHAR(64) NOT NULL,
  `type` VARCHAR(150) NOT NULL,
  `reason` TEXT NOT NULL,
  `submitted_date` DATE NOT NULL,
  `status` ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `reviewer_id` VARCHAR(64) NULL,
  `reviewer_user_id` VARCHAR(64) NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_req_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_req_lecturer` FOREIGN KEY (`reviewer_id`) REFERENCES `lecturers`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_req_user` FOREIGN KEY (`reviewer_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `theses` (
  `id` VARCHAR(64) NOT NULL,
  `student_id` VARCHAR(64) NOT NULL,
  `mentor_id` VARCHAR(64) NULL,
  `semester_id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `status` ENUM('in_progress','defended') NOT NULL DEFAULT 'in_progress',
  `defense_date` DATE NULL,
  `council_room` VARCHAR(64) NULL,
  `score` FLOAT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_theses_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_theses_mentor` FOREIGN KEY (`mentor_id`) REFERENCES `lecturers`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_theses_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `internships` (
  `id` VARCHAR(64) NOT NULL,
  `student_id` VARCHAR(64) NOT NULL,
  `supervisor_id` VARCHAR(64) NULL,
  `semester_id` VARCHAR(64) NOT NULL,
  `company` VARCHAR(150) NOT NULL,
  `position` VARCHAR(150) NOT NULL,
  `company_mentor` VARCHAR(150) NULL,
  `status` ENUM('ongoing','completed') NOT NULL DEFAULT 'ongoing',
  `midterm_score` FLOAT NULL,
  `final_score` FLOAT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_ojt_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ojt_supervisor` FOREIGN KEY (`supervisor_id`) REFERENCES `lecturers`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ojt_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `scientific_research` (
  `id` VARCHAR(64) NOT NULL,
  `lead_student_id` VARCHAR(64) NOT NULL,
  `mentor_id` VARCHAR(64) NULL,
  `title` VARCHAR(255) NOT NULL,
  `award` VARCHAR(255) NULL DEFAULT 'Chưa nghiệm thu',
  `status` ENUM('reviewing','approved','finished') NOT NULL DEFAULT 'reviewing',
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_sr_student` FOREIGN KEY (`lead_student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sr_mentor` FOREIGN KEY (`mentor_id`) REFERENCES `lecturers`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `tuitions` (
  `id` VARCHAR(64) NOT NULL,
  `student_id` VARCHAR(64) NOT NULL,
  `semester_id` VARCHAR(64) NOT NULL,
  `total_fee` BIGINT NOT NULL DEFAULT 0,
  `paid_amount` BIGINT NOT NULL DEFAULT 0,
  `status` ENUM('paid','unpaid') NOT NULL DEFAULT 'unpaid',
  `last_reminded_at` DATE NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tuition_stu_sem` (`student_id`, `semester_id`),
  CONSTRAINT `fk_tui_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tui_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `scholarships` (
  `id` VARCHAR(64) NOT NULL,
  `student_id` VARCHAR(64) NOT NULL,
  `semester_id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `amount` BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_sch_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sch_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `events` (
  `id` VARCHAR(64) NOT NULL,
  `semester_id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `speaker` VARCHAR(150) NOT NULL,
  `start_at` VARCHAR(32) NOT NULL,
  `location` VARCHAR(150) NOT NULL,
  `points` INT NOT NULL DEFAULT 5,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_ev_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `event_registrations` (
  `id` VARCHAR(64) NOT NULL,
  `event_id` VARCHAR(64) NOT NULL,
  `student_id` VARCHAR(64) NOT NULL,
  `checked_in` TINYINT(1) NOT NULL DEFAULT 0,
  `checked_in_at` VARCHAR(32) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_evreg_event_stu` (`event_id`, `student_id`),
  CONSTRAINT `fk_evreg_event` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_evreg_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` VARCHAR(64) NOT NULL,
  `recipient_user_id` VARCHAR(64) NULL,
  `sender_user_id` VARCHAR(64) NULL,
  `type` ENUM('general','academic_warning','tuition','exam','request') NOT NULL DEFAULT 'general',
  `title` VARCHAR(255) NOT NULL,
  `body` TEXT NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` VARCHAR(32) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_ntf_recipient` FOREIGN KEY (`recipient_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ntf_sender` FOREIGN KEY (`sender_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `alumni_surveys` (
  `id` VARCHAR(64) NOT NULL,
  `semester_id` VARCHAR(64) NOT NULL,
  `survey_year` INT NOT NULL,
  `survey_date` DATE NOT NULL,
  `sample_size` INT NOT NULL DEFAULT 0,
  `right_field` INT NOT NULL DEFAULT 0,
  `other_field` INT NOT NULL DEFAULT 0,
  `post_grad` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_alumni_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `email_domains` (
  `id` VARCHAR(64) NOT NULL,
  `domain` VARCHAR(120) NOT NULL,
  `label` VARCHAR(150) NULL DEFAULT '',
  `is_default` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_email_domains_domain` (`domain`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `system_settings` (
  `key` VARCHAR(80) NOT NULL,
  `value` TEXT NOT NULL,
  `description` VARCHAR(255) NULL DEFAULT '',
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `app_info` (
  `id` VARCHAR(32) NOT NULL DEFAULT 'default',
  `app_name` VARCHAR(150) NOT NULL DEFAULT 'Hệ thống Quản lý Sinh viên Khoa CNTT',
  `short_name` VARCHAR(60) NOT NULL DEFAULT 'QLSV-CNTT',
  `school_name` VARCHAR(150) NOT NULL DEFAULT 'Trường Đại Học',
  `faculty_name` VARCHAR(150) NOT NULL DEFAULT 'KHOA CÔNG NGHỆ THÔNG TIN',
  `subtitle` VARCHAR(255) NULL DEFAULT 'Hệ thống Quản lý & Học vụ Tích hợp',
  `version` VARCHAR(32) NOT NULL DEFAULT '1.0.0',
  `logo_url` LONGTEXT NOT NULL,
  `logo_shape` ENUM('rounded','circle','square') NOT NULL DEFAULT 'rounded',
  `logo_fit` ENUM('contain','cover') NOT NULL DEFAULT 'contain',
  `logo_bg` VARCHAR(32) NOT NULL DEFAULT '#ffffff',
  `support_email` VARCHAR(150) NULL DEFAULT 'hotro.cntt@university.edu.vn',
  `support_phone` VARCHAR(40) NULL DEFAULT '028 3800 1234',
  `address` VARCHAR(255) NULL DEFAULT 'Khu đô thị Đại học, TP. Hồ Chí Minh',
  `website` VARCHAR(255) NULL DEFAULT 'https://fit.university.edu.vn',
  `copyright` VARCHAR(255) NULL DEFAULT '© 2026 Khoa Công nghệ Thông tin',
  `updated_at` VARCHAR(32) NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
