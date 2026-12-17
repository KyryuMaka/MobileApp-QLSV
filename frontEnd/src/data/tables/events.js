// Table: events (Sự kiện Khoa & Điểm rèn luyện - chuẩn ISO DATETIME SQL)
// PK: id | FK: semesterId -> semesters.id
export const EVENTS_TABLE = [
  {
    id: "ev1",
    semesterId: "sem1",
    title: "Talkshow: Xu hướng Cloud Computing & AI 2026",
    speaker: "Google Developer Expert",
    startAt: "2026-11-20T08:30:00",
    location: "Hội trường A",
    points: 5,
  },
  {
    id: "ev2",
    semesterId: "sem1",
    title: "Ngày hội Phỏng vấn Tuyển dụng Khoa CNTT",
    speaker: "Doanh nghiệp đối tác",
    startAt: "2026-12-05T08:00:00",
    location: "Sảnh B",
    points: 10,
  },
  {
    id: "ev3",
    semesterId: "sem1",
    title: "Workshop: Kỹ năng viết CV và Phỏng vấn ngành Tech",
    speaker: "HR Manager - VNG",
    startAt: "2026-12-12T14:00:00",
    location: "Phòng Hội thảo C201",
    points: 5,
  },
];
