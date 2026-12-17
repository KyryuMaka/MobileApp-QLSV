import React, { createContext, useState, useContext } from "react";
import { authenticateUser, logoutUser } from "../services/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = Chưa đăng nhập

  const login = async (username, password) => {
    const result = await authenticateUser(username, password);
    if (result.success) {
      setUser(result.user);
      return { success: true };
    }
    return { success: false, message: result.message };
  };

  const updateUser = (partial) => {
    if (!partial || typeof partial !== "object") return;
    setUser((prev) => (prev ? { ...prev, ...partial } : prev));
  };

  const logout = () => {
    logoutUser();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
