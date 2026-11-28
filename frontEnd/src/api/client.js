import axios from "axios";

// Đổi localhost thành địa chỉ IP máy tính khi test trên điện thoại thật
// Ví dụ: "http://192.168.1.15:5000/api"
const BASE_URL = "http://10.0.2.2:5000/api"; // 10.0.2.2 cho máy ảo Android Studio, hoặc http://localhost:5000/api cho Web/iOS Simulator

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

export const studentApi = {
  getAll: (params) => apiClient.get("/students", { params }),
  getById: (id) => apiClient.get(`/students/${id}`),
  create: (data) => apiClient.post("/students", data),
  update: (id, data) => apiClient.put(`/students/${id}`, data),
  delete: (id) => apiClient.delete(`/students/${id}`),
};

export default apiClient;