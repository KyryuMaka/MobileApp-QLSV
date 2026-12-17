import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { fetchAppBranding } from "../services/api";

export const DEFAULT_BRANDING = {
  id: "default",
  appName: "Hệ thống Quản lý Sinh viên Khoa CNTT",
  shortName: "QLSV-CNTT",
  schoolName: "Trường Đại Học",
  facultyName: "KHOA CÔNG NGHỆ THÔNG TIN",
  subtitle: "Hệ thống Quản lý & Học vụ Tích hợp",
  version: "1.0.0",
  logoUrl: "",
  logoShape: "rounded", // rounded | circle | square
  logoFit: "contain",   // contain | cover
  logoBg: "#ffffff",
  supportEmail: "hotro.cntt@university.edu.vn",
  supportPhone: "028 3800 1234",
  address: "Khu đô thị Đại học, TP. Hồ Chí Minh",
  website: "https://fit.university.edu.vn",
  copyright: "© 2026 Khoa Công nghệ Thông tin",
  updatedAt: "",
};

const BrandingContext = createContext({
  branding: DEFAULT_BRANDING,
  setBranding: () => {},
  refreshBranding: async () => {},
});

export function BrandingProvider({ children }) {
  const [branding, setBrandingState] = useState(DEFAULT_BRANDING);

  const setBranding = useCallback((next) => {
    if (!next || typeof next !== "object") return;
    setBrandingState((prev) => ({ ...prev, ...next }));
  }, []);

  const refreshBranding = useCallback(async () => {
    try {
      const data = await fetchAppBranding();
      if (data && typeof data === "object") {
        setBrandingState({ ...DEFAULT_BRANDING, ...data });
      }
    } catch {
      // Giữ mặc định nếu chưa kết nối backend
    }
  }, []);

  useEffect(() => {
    refreshBranding();
  }, [refreshBranding]);

  return (
    <BrandingContext.Provider value={{ branding, setBranding, refreshBranding }}>
      {children}
    </BrandingContext.Provider>
  );
}

export const useBranding = () => useContext(BrandingContext);
