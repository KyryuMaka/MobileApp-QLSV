import axios from "axios";
import { Platform, NativeModules } from "react-native";

// Tự động phát hiện địa chỉ IP máy tính đang chạy Metro/Express khi mở trên Expo Go (điện thoại thật)
const detectApiBaseUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, "");
  }

  if (Platform.OS === "web") {
    const host =
      typeof window !== "undefined" && window.location?.hostname
        ? window.location.hostname
        : "localhost";
    return `http://${host}:3000/api`;
  }

  const scriptURL = NativeModules?.SourceCode?.scriptURL || "";
  const match = scriptURL.match(/^https?:\/\/([^:/]+)/i);
  if (match && match[1]) {
    let host = match[1];
    // Android Emulator đôi khi trả localhost/127.0.0.1 khi dùng adb reverse, ngược lại ưu tiên IP LAN thật
    if (Platform.OS === "android" && (host === "localhost" || host === "127.0.0.1")) {
      host = "10.0.2.2";
    }
    return `http://${host}:3000/api`;
  }

  return Platform.OS === "android"
    ? "http://10.0.2.2:3000/api"
    : "http://localhost:3000/api";
};

export const API_BASE_URL = detectApiBaseUrl();

let authToken = null;

export const setAuthToken = (token) => {
  authToken = token || null;
};

export const getAuthToken = () => authToken;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 12000,
});

// Tự động đính kèm JWT Bearer Token vào mọi request tới Express Backend
apiClient.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const serverMessage = error?.response?.data?.message;
    if (serverMessage) {
      return Promise.reject(new Error(serverMessage));
    }
    if (error.code === "ECONNABORTED" || !error.response) {
      return Promise.reject(
        new Error(
          `Không thể kết nối Backend (${API_BASE_URL}). Hãy kiểm tra XAMPP MySQL và lệnh "npm run dev" trong backEnd/.`
        )
      );
    }
    return Promise.reject(new Error(error.message || "Lỗi kết nối máy chủ Backend."));
  }
);

export default apiClient;
