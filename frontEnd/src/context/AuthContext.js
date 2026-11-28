import React, { createContext, useState, useContext } from "react";

const AuthContext = createContext();

// Dữ liệu tài khoản mẫu phục vụ kiểm thử nhanh
const MOCK_ACCOUNTS = [
  {
    username: "admin",
    password: "123",
    role: "admin",
    name: "TS. Hoàng Minh (Trưởng Khoa)",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150",
  },
  {
    username: "gv_ha",
    password: "123",
    role: "lecturer",
    name: "TS. Nguyễn Thị Hà (CVHT)",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150",
  },
  {
    username: "SV001",
    password: "123",
    role: "student",
    name: "Nguyễn Văn An",
    studentCode: "SV001",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
  },
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = Chưa đăng nhập

  const login = (username, password) => {
    const found = MOCK_ACCOUNTS.find(
      (acc) => acc.username.toLowerCase() === username.trim().toLowerCase() && acc.password === password
    );

    if (found) {
      setUser(found);
      return { success: true };
    }
    return { success: false, message: "Tài khoản hoặc mật khẩu không chính xác!" };
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}