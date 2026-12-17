// Table: internships (Thực tập Doanh nghiệp - OJT)
// PK: id | FK: studentId -> students.id, supervisorId -> lecturers.id, semesterId -> semesters.id
export const INTERNSHIPS_TABLE = [
  {
    id: "in1",
    studentId: "stu1",
    supervisorId: "lec1",
    semesterId: "sem1",
    company: "FPT Software",
    position: "NodeJS / React Native Intern",
    companyMentor: "Anh Trần Tuấn (Tech Lead)",
    status: "ongoing", // ongoing | completed
    midtermScore: 8.5,
    finalScore: null,
  },
  {
    id: "in2",
    studentId: "stu2",
    supervisorId: "lec2",
    semesterId: "sem1",
    company: "VNG Corporation",
    position: "Business Analyst Intern",
    companyMentor: "Chị Lan Hương (Senior PM)",
    status: "completed",
    midtermScore: 9.0,
    finalScore: 9.5,
  },
  {
    id: "in3",
    studentId: "stu3",
    supervisorId: "lec3",
    semesterId: "sem1",
    company: "Viettel Solutions",
    position: "Frontend Web Developer",
    companyMentor: "Anh Phạm Quang",
    status: "ongoing",
    midtermScore: 7.0,
    finalScore: null,
  },
];
