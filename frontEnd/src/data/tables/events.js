// Table: events (Sự kiện Khoa & Điểm rèn luyện)
// PK: id | FK: semesterId -> semesters.id
export const EVENTS_TABLE = [
  {
    id: "ev1",
    semesterId: "sem1",
    title: "Talkshow: Xu hướng Cloud Computing & AI 2026",
    speaker: "Google Developer Expert",
    date: "2026-11-20 08:30",
    location: "Hội trường A",
    points: 5,
  },
  {
    id: "ev2",
    semesterId: "sem1",
    title: "Ngày hội Phỏng vấn Tuyển dụng Khoa CNTT",
    speaker: "Doanh nghiệp đối tác",
    date: "2026-12-05 08:00",
    location: "Sảnh B",
    points: 10,
  },
  {
    id: "ev3",
    semesterId: "sem1",
    title: "Workshop: Kỹ năng viết CV và Phỏng vấn ngành Tech",
    speaker: "HR Manager - VNG",
    date: "2026-12-12 14:00",
    location: "Phòng Hội thảo C201",
    points: 5,
  },
];
