// Table: alumni_surveys (Khảo sát tình hình việc làm cựu sinh viên sau tốt nghiệp)
// PK: id | FK: semesterId -> semesters.id
export const ALUMNI_SURVEYS_TABLE = [
  {
    id: "as1",
    semesterId: "sem1",
    surveyYear: 2026,
    surveyDate: "2026-11-30",
    sampleSize: 215,
    rightField: 78, // % làm đúng chuyên ngành
    otherField: 14, // % làm khác khối ngành
    postGrad: 8,    // % học Thạc sĩ / Tiến sĩ
  },
  {
    id: "as2",
    semesterId: "sem2",
    surveyYear: 2027,
    surveyDate: "2027-05-30",
    sampleSize: 230,
    rightField: 81,
    otherField: 12,
    postGrad: 7,
  },
];
