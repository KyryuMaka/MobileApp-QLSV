// Table: classes (Lớp sinh hoạt)
// PK: id | FK: majorId -> majors.id, advisorId -> lecturers.id
export const CLASSES_TABLE = [
  {
    id: "cls1",
    className: "20DTH01",
    courseYear: "K20 (2022 - 2026)",
    majorId: "maj1",
    advisorId: "lec1",
  },
  {
    id: "cls2",
    className: "21KTP01",
    courseYear: "K21 (2023 - 2027)",
    majorId: "maj2",
    advisorId: "lec2",
  },
  {
    id: "cls3",
    className: "22HTTT1",
    courseYear: "K22 (2024 - 2028)",
    majorId: "maj3",
    advisorId: "lec3",
  },
];
