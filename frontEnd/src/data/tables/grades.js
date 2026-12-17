// Table: grades (Điểm học phần của sinh viên)
// PK: id | FK: studentId -> students.id, subjectId -> subjects.id, semesterId -> semesters.id
export const GRADES_TABLE = [
  // SV001 - Nguyễn Văn An
  { id: "grd1", studentId: "stu1", subjectId: "sub1", semesterId: "sem1", score: 8.5 },
  { id: "grd2", studentId: "stu1", subjectId: "sub2", semesterId: "sem1", score: 9.0 },
  { id: "grd3", studentId: "stu1", subjectId: "sub3", semesterId: "sem2", score: 7.5 },
  { id: "grd4", studentId: "stu1", subjectId: "sub4", semesterId: "sem2", score: 8.0 },

  // SV002 - Trần Thị Bích
  { id: "grd5", studentId: "stu2", subjectId: "sub8", semesterId: "sem1", score: 9.5 },
  { id: "grd6", studentId: "stu2", subjectId: "sub9", semesterId: "sem1", score: 8.5 },
  { id: "grd7", studentId: "stu2", subjectId: "sub5", semesterId: "sem2", score: 9.0 },

  // SV003 - Lê Hoàng Long
  { id: "grd8", studentId: "stu3", subjectId: "sub11", semesterId: "sem1", score: 4.5 },
  { id: "grd9", studentId: "stu3", subjectId: "sub12", semesterId: "sem1", score: 4.0 },

  // SV004 - Đỗ Quốc Việt
  { id: "grd10", studentId: "stu4", subjectId: "sub1", semesterId: "sem1", score: 8.0 },
  { id: "grd11", studentId: "stu4", subjectId: "sub2", semesterId: "sem1", score: 7.5 },
  { id: "grd12", studentId: "stu4", subjectId: "sub6", semesterId: "sem2", score: 8.5 },

  // SV005 - Phạm Quốc Bảo
  { id: "grd13", studentId: "stu5", subjectId: "sub2", semesterId: "sem1", score: 7.0 },
  { id: "grd14", studentId: "stu5", subjectId: "sub3", semesterId: "sem1", score: 6.5 },

  // SV006 - Vũ Đình Trọng
  { id: "grd15", studentId: "stu6", subjectId: "sub8", semesterId: "sem1", score: 5.0 },
  { id: "grd16", studentId: "stu6", subjectId: "sub9", semesterId: "sem1", score: 4.5 },
];
