import axios from "axios";
import { Platform, NativeModules } from "react-native";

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
    if (Platform.OS === "android" && (host === "localhost" || host === "127.0.0.1")) {
      host = "10.0.2.2";
    }
    return `http://${host}:3000/api`;
  }

  return Platform.OS === "android"
    ? "http://10.0.2.2:3000/api"
    : "http://localhost:3000/api";
};

let currentBaseUrl = detectApiBaseUrl();
let authToken = null;

export const getApiBaseUrl = () => currentBaseUrl;
export const API_BASE_URL = currentBaseUrl;

// Biến đường dẫn tĩnh tương đối (/uploads/...) thành URL đầy đủ theo IP Backend hiện tại
export const resolveAssetUrl = (pathOrUrl) => {
  const raw = (pathOrUrl || "").trim();
  if (!raw) return "";
  if (/^(https?:|data:|file:)/i.test(raw)) return raw;
  const origin = currentBaseUrl.replace(/\/api\/?$/, "");
  return `${origin}${raw.startsWith("/") ? raw : `/${raw}`}`;
};

export const normalizeApiUrl = (input) => {
  const raw = (input || "").trim();
  if (!raw) return currentBaseUrl;
  let url = raw;
  if (!/^https?:\/\//i.test(url)) {
    url = url.includes(":") ? `http://${url}` : `http://${url}:3000`;
  }
  url = url.replace(/\/+$/, "");
  if (!url.endsWith("/api")) {
    url = `${url}/api`;
  }
  return url;
};

export const setApiBaseUrl = (input) => {
  const next = normalizeApiUrl(input);
  currentBaseUrl = next;
  apiClient.defaults.baseURL = next;
  return next;
};

export const setAuthToken = (token) => {
  authToken = token || null;
};

export const getAuthToken = () => authToken;

const apiClient = axios.create({
  baseURL: currentBaseUrl,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    Accept: "application/json; charset=utf-8",
  },
  timeout: 12000,
});

apiClient.interceptors.request.use((config) => {
  config.baseURL = currentBaseUrl;
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

// Tự động chuyển đổi các trường avatar dạng đường dẫn tương đối (/uploads/...) sang URL đầy đủ theo IP hiện tại
const resolveUploadUrlsDeep = (data) => {
  if (!data || typeof data !== "object") return data;
  if (Array.isArray(data)) {
    for (let i = 0; i < data.length; i++) {
      resolveUploadUrlsDeep(data[i]);
    }
    return data;
  }
  for (const key of Object.keys(data)) {
    const val = data[key];
    if (
      key === "avatar" &&
      typeof val === "string" &&
      val.startsWith("/uploads/")
    ) {
      data[key] = resolveAssetUrl(val);
    } else if (val && typeof val === "object") {
      resolveUploadUrlsDeep(val);
    }
  }
  return data;
};

apiClient.interceptors.response.use(
  (response) => resolveUploadUrlsDeep(response.data),
  (error) => {
    const serverMessage = error?.response?.data?.message;
    if (serverMessage) {
      return Promise.reject(new Error(serverMessage));
    }
    if (error.code === "ECONNABORTED" || !error.response) {
      return Promise.reject(
        new Error(
          `Không thể kết nối Backend (${currentBaseUrl}). Hãy kiểm tra máy tính & điện thoại cùng Wi-Fi, mở cổng 3000 Firewall, hoặc chạm vào dòng IP phía dưới để đổi IP.`
        )
      );
    }
    return Promise.reject(new Error(error.message || "Lỗi kết nối máy chủ Backend."));
  }
);

export const checkBackendHealth = async () => {
  try {
    const data = await apiClient.get("/health");
    return { success: true, data };
  } catch (err) {
    return { success: false, message: err.message };
  }
};

export default apiClient;
