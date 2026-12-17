import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { SystemSetting } from "../models/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_DIR = path.resolve(__dirname, "../../uploads");

export const BRANDING_DEFAULTS = {
  logoUrl: "",
  schoolName: "Trường Đại Học",
  facultyName: "KHOA CÔNG NGHỆ THÔNG TIN",
  subtitle: "Hệ thống Quản lý & Học vụ Tích hợp",
  logoShape: "rounded", // rounded | circle | square
  logoFit: "contain",   // contain | cover
  logoBg: "#ffffff",
};

const KEY_MAP = {
  logoUrl: "app_logo_url",
  schoolName: "app_school_name",
  facultyName: "app_faculty_name",
  subtitle: "app_subtitle",
  logoShape: "app_logo_shape",
  logoFit: "app_logo_fit",
  logoBg: "app_logo_bg",
};

const ensureUploadsDir = () => {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
};

export const removeUploadedLogoFile = (logoUrl) => {
  if (!logoUrl || typeof logoUrl !== "string" || !logoUrl.startsWith("/uploads/")) {
    return;
  }
  const fileName = path.basename(logoUrl);
  if (!fileName || fileName.includes("..")) return;
  const fullPath = path.join(UPLOADS_DIR, fileName);
  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch {
    // Bỏ qua lỗi xóa file cũ
  }
};

export const getBrandingSettings = async () => {
  try {
    const rows = await SystemSetting.findAll();
    const map = {};
    rows.forEach((r) => {
      map[r.key] = r.value;
    });
    return {
      logoUrl: map[KEY_MAP.logoUrl] ?? BRANDING_DEFAULTS.logoUrl,
      schoolName: map[KEY_MAP.schoolName] || BRANDING_DEFAULTS.schoolName,
      facultyName: map[KEY_MAP.facultyName] || BRANDING_DEFAULTS.facultyName,
      subtitle: map[KEY_MAP.subtitle] || BRANDING_DEFAULTS.subtitle,
      logoShape: ["rounded", "circle", "square"].includes(map[KEY_MAP.logoShape])
        ? map[KEY_MAP.logoShape]
        : BRANDING_DEFAULTS.logoShape,
      logoFit: ["contain", "cover"].includes(map[KEY_MAP.logoFit])
        ? map[KEY_MAP.logoFit]
        : BRANDING_DEFAULTS.logoFit,
      logoBg: map[KEY_MAP.logoBg] || BRANDING_DEFAULTS.logoBg,
    };
  } catch {
    return { ...BRANDING_DEFAULTS };
  }
};

export const saveBrandingSettings = async (updates = {}) => {
  const entries = [];
  for (const [prop, dbKey] of Object.entries(KEY_MAP)) {
    if (updates[prop] !== undefined) {
      let val = String(updates[prop] ?? "").trim();
      if (prop === "logoShape" && !["rounded", "circle", "square"].includes(val)) {
        val = BRANDING_DEFAULTS.logoShape;
      }
      if (prop === "logoFit" && !["contain", "cover"].includes(val)) {
        val = BRANDING_DEFAULTS.logoFit;
      }
      entries.push({ key: dbKey, value: val });
    }
  }

  for (const item of entries) {
    await SystemSetting.upsert({
      key: item.key,
      value: item.value,
      description: `Cấu hình thương hiệu (${item.key})`,
    });
  }

  return getBrandingSettings();
};

const MIME_TO_EXT = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
};

export const saveLogoFromBase64 = async (imageBase64, mimeType = "image/png") => {
  if (!imageBase64 || typeof imageBase64 !== "string") {
    throw new Error("Không nhận được dữ liệu hình ảnh để tải lên!");
  }

  let detectedMime = (mimeType || "image/png").toLowerCase();
  let pureBase64 = imageBase64.trim();

  const dataUriMatch = pureBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataUriMatch) {
    detectedMime = dataUriMatch[1].toLowerCase();
    pureBase64 = dataUriMatch[2];
  }

  const ext = MIME_TO_EXT[detectedMime] || "png";
  const buffer = Buffer.from(pureBase64, "base64");
  if (!buffer.length) {
    throw new Error("Dữ liệu ảnh Base64 không hợp lệ!");
  }
  if (buffer.length > 5 * 1024 * 1024) {
    throw new Error("Kích thước ảnh logo vượt quá giới hạn 5MB. Vui lòng chọn ảnh nhẹ hơn!");
  }

  ensureUploadsDir();
  const prev = await getBrandingSettings();
  const fileName = `logo_${Date.now()}.${ext}`;
  const fullPath = path.join(UPLOADS_DIR, fileName);
  fs.writeFileSync(fullPath, buffer);

  // Xóa file logo cũ trên ổ đĩa (nếu có)
  if (prev.logoUrl && prev.logoUrl.startsWith("/uploads/")) {
    removeUploadedLogoFile(prev.logoUrl);
  }

  const nextUrl = `/uploads/${fileName}`;
  return saveBrandingSettings({ logoUrl: nextUrl });
};

export const saveStudentAvatarFromBase64 = (
  studentCode,
  imageBase64,
  mimeType = "image/jpeg",
  prevAvatarUrl = ""
) => {
  if (!imageBase64 || typeof imageBase64 !== "string") {
    throw new Error("Không nhận được dữ liệu hình ảnh sinh viên để tải lên!");
  }

  let detectedMime = (mimeType || "image/jpeg").toLowerCase();
  let pureBase64 = imageBase64.trim();

  const dataUriMatch = pureBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataUriMatch) {
    detectedMime = dataUriMatch[1].toLowerCase();
    pureBase64 = dataUriMatch[2];
  }

  const ext = MIME_TO_EXT[detectedMime] || "jpg";
  const buffer = Buffer.from(pureBase64, "base64");
  if (!buffer.length) {
    throw new Error("Dữ liệu ảnh sinh viên không hợp lệ!");
  }
  if (buffer.length > 5 * 1024 * 1024) {
    throw new Error("Kích thước ảnh vượt quá 5MB. Vui lòng chọn ảnh nhẹ hơn!");
  }

  ensureUploadsDir();
  const safeCode = String(studentCode || "sv")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .toLowerCase();
  const fileName = `avatar_${safeCode}_${Date.now()}.${ext}`;
  const fullPath = path.join(UPLOADS_DIR, fileName);
  fs.writeFileSync(fullPath, buffer);

  if (prevAvatarUrl && prevAvatarUrl.startsWith("/uploads/")) {
    removeUploadedLogoFile(prevAvatarUrl);
  }

  return `/uploads/${fileName}`;
};
