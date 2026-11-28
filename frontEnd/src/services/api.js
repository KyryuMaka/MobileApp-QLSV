// src/services/api.js
import { INITIAL_STUDENTS, INITIAL_TIMETABLE, INITIAL_ANALYTICS } from "../data/mockData";

// Biến in-memory giả lập Database
let studentsDb = [...INITIAL_STUDENTS];
let timetableDb = [...INITIAL_TIMETABLE];

// Hàm giả lập độ trễ mạng Internet (300ms)
const simulateDelay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

// ================= SINH VIÊN (STUDENTS) =================
export const fetchStudents = async () => {
  await simulateDelay();
  // SAU NÀY KẾT NỐI BACKEND: const res = await axios.get('/api/students'); return res.data;
  return [...studentsDb];
};

export const fetchStudentById = async (id) => {
  await simulateDelay();
  return studentsDb.find((s) => s.id === id) || null;
};

export const createStudent = async (newStudentData) => {
  await simulateDelay();
  const created = {
    ...newStudentData,
    id: String(Date.now()),
    grades: newStudentData.grades || [],
  };
  studentsDb.unshift(created);
  return created;
};

export const updateStudent = async (id, updatedData) => {
  await simulateDelay();
  studentsDb = studentsDb.map((s) => (s.id === id ? { ...s, ...updatedData } : s));
  return studentsDb.find((s) => s.id === id);
};

export const deleteStudent = async (id) => {
  await simulateDelay();
  studentsDb = studentsDb.filter((s) => s.id !== id);
  return { success: true };
};

// ================= THỜI KHÓA BIỂU (TIMETABLE) =================
export const fetchTimetable = async (studentCode = null, dayOfWeek = null) => {
  await simulateDelay();
  let list = [...timetableDb];
  if (studentCode) {
    list = list.filter((item) => item.studentCode === studentCode);
  }
  if (dayOfWeek) {
    list = list.filter((item) => Number(item.dayOfWeek) === Number(dayOfWeek));
  }
  return list;
};

// ================= PHÂN TÍCH & BÁO CÁO (ANALYTICS) =================
export const fetchAnalyticsData = async (semester = "HK1-2026") => {
  await simulateDelay();
  return INITIAL_ANALYTICS;
};

// import axios from 'axios';

// const API = axios.create({
//   baseURL: 'http://<IP_MAY_TINH_CUA_BAN>:5000/api', // Đường dẫn server Express
// });

// export const fetchStudents = async () => {
//   const res = await API.get('/students');
//   return res.data;
// };

// export const createStudent = async (newStudentData) => {
//   const res = await API.post('/students', newStudentData);
//   return res.data;
// };