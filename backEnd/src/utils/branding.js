import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { AppInfo, SystemSetting } from "../models/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_DIR = path.resolve(__dirname, "../../uploads");

export const APP_INFO_DEFAULTS = {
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
};

// Giữ alias tương thích ngược
export const BRANDING_DEFAULTS = APP_INFO_DEFAULTS;

const ALLOWED_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

const EXT_TO_MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

const nowSqlDateTime = () => new Date().toISOString().slice(0, 19).replace("T", " ");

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

/**
 * Chuyển đổi chuỗi Base64 (hoặc Data URI) thành chuỗi mã hóa chuẩn `data:image/...;base64,...`
 * để lưu trực tiếp vào cột LONGTEXT trong MySQL (không phụ thuộc thư mục uploads/ hay IP máy chủ).
 */
export const buildBase64DataUri = (
  imageBase64,
  mimeType = "image/jpeg",
  maxBytes = 3 * 1024 * 1024
) => {
  if (!imageBase64 || typeof imageBase64 !== "string") {
    throw new Error("Không nhận được dữ liệu hình ảnh để lưu vào cơ sở dữ liệu!");
  }

  let detectedMime = (mimeType || "image/jpeg").toLowerCase().trim();
  let pureBase64 = imageBase64.trim();

  const dataUriMatch = pureBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
  if (dataUriMatch) {
    detectedMime = dataUriMatch[1].toLowerCase();
    pureBase64 = dataUriMatch[2].trim();
  }

  if (detectedMime === "image/jpg") detectedMime = "image/jpeg";
  if (!ALLOWED_MIMES.has(detectedMime)) {
    detectedMime = "image/jpeg";
  }

  // Làm sạch khoảng trắng / xuống dòng nếu có
  pureBase64 = pureBase64.replace(/\s+/g, "");
  const buffer = Buffer.from(pureBase64, "base64");
  if (!buffer.length) {
    throw new Error("Dữ liệu mã hóa ảnh Base64 không hợp lệ!");
  }
  if (buffer.length > maxBytes) {
    const mb = (maxBytes / (1024 * 1024)).toFixed(0);
    throw new Error(`Kích thước ảnh vượt quá giới hạn ${mb}MB. Vui lòng chọn ảnh nhẹ hơn!`);
  }

  return `data:${detectedMime};base64,${pureBase64}`;
};

// Nếu từng lưu logo ở ổ đĩa (/uploads/...) -> chuyển tự động sang Base64 Data URI để lưu trong DB
const tryConvertLocalUploadToDataUri = (relativeUrl) => {
  if (!relativeUrl || !relativeUrl.startsWith("/uploads/")) return relativeUrl || "";
  const fileName = path.basename(relativeUrl);
  const fullPath = path.join(UPLOADS_DIR, fileName);
  try {
    if (fs.existsSync(fullPath)) {
      const ext = path.extname(fileName).toLowerCase();
      const mime = EXT_TO_MIME[ext] || "image/png";
      const b64 = fs.readFileSync(fullPath).toString("base64");
      return `data:${mime};base64,${b64}`;
    }
  } catch {
    // Giữ nguyên nếu không đọc được file
  }
  return relativeUrl;
};

const formatAppInfoRow = (row) => {
  const plain = row?.toJSON ? row.toJSON() : row || {};
  return {
    id: plain.id || "default",
    appName: plain.appName || APP_INFO_DEFAULTS.appName,
    shortName: plain.shortName || APP_INFO_DEFAULTS.shortName,
    schoolName: plain.schoolName || APP_INFO_DEFAULTS.schoolName,
    facultyName: plain.facultyName || APP_INFO_DEFAULTS.facultyName,
    subtitle: plain.subtitle ?? APP_INFO_DEFAULTS.subtitle,
    version: plain.version || APP_INFO_DEFAULTS.version,
    logoUrl: plain.logoUrl ?? "",
    logoShape: ["rounded", "circle", "square"].includes(plain.logoShape)
      ? plain.logoShape
      : APP_INFO_DEFAULTS.logoShape,
    logoFit: ["contain", "cover"].includes(plain.logoFit)
      ? plain.logoFit
      : APP_INFO_DEFAULTS.logoFit,
    logoBg: plain.logoBg || APP_INFO_DEFAULTS.logoBg,
    supportEmail: plain.supportEmail ?? APP_INFO_DEFAULTS.supportEmail,
    supportPhone: plain.supportPhone ?? APP_INFO_DEFAULTS.supportPhone,
    address: plain.address ?? APP_INFO_DEFAULTS.address,
    website: plain.website ?? APP_INFO_DEFAULTS.website,
    copyright: plain.copyright ?? APP_INFO_DEFAULTS.copyright,
    updatedAt: plain.updatedAt || nowSqlDateTime(),
  };
};

// Đảm bảo bảng app_info luôn có bản ghi mặc định (tự đồng bộ từ system_settings cũ nếu có)
export const ensureAppInfoInitialized = async () => {
  const existing = await AppInfo.findByPk("default");
  if (existing) return formatAppInfoRow(existing);

  const initial = { ...APP_INFO_DEFAULTS, updatedAt: nowSqlDateTime() };
  try {
    const legacyRows = await SystemSetting.findAll();
    const map = {};
    legacyRows.forEach((r) => {
      map[r.key] = r.value;
    });
    if (map.app_logo_url) initial.logoUrl = tryConvertLocalUploadToDataUri(map.app_logo_url);
    if (map.app_school_name) initial.schoolName = map.app_school_name;
    if (map.app_faculty_name) initial.facultyName = map.app_faculty_name;
    if (map.app_subtitle) initial.subtitle = map.app_subtitle;
    if (["rounded", "circle", "square"].includes(map.app_logo_shape)) {
      initial.logoShape = map.app_logo_shape;
    }
    if (["contain", "cover"].includes(map.app_logo_fit)) {
      initial.logoFit = map.app_logo_fit;
    }
    if (map.app_logo_bg) initial.logoBg = map.app_logo_bg;
  } catch {
    // Bỏ qua nếu chưa có bảng system_settings
  }

  const created = await AppInfo.create(initial);
  return formatAppInfoRow(created);
};

export const getBrandingSettings = async () => {
  try {
    const row = await AppInfo.findByPk("default");
    if (!row) {
      return ensureAppInfoInitialized();
    }
    return formatAppInfoRow(row);
  } catch {
    return { ...APP_INFO_DEFAULTS };
  }
};

export const saveBrandingSettings = async (updates = {}) => {
  await ensureAppInfoInitialized();
  const row = await AppInfo.findByPk("default");

  const allowedFields = [
    "appName",
    "shortName",
    "schoolName",
    "facultyName",
    "subtitle",
    "version",
    "logoUrl",
    "logoShape",
    "logoFit",
    "logoBg",
    "supportEmail",
    "supportPhone",
    "address",
    "website",
    "copyright",
  ];

  const patch = { updatedAt: nowSqlDateTime() };
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      let val = String(updates[field] ?? "").trim();
      if (field === "logoShape" && !["rounded", "circle", "square"].includes(val)) {
        val = APP_INFO_DEFAULTS.logoShape;
      }
      if (field === "logoFit" && !["contain", "cover"].includes(val)) {
        val = APP_INFO_DEFAULTS.logoFit;
      }
      patch[field] = val;
    }
  }

  await row.update(patch);
  return formatAppInfoRow(row);
};

// Lưu trực tiếp ảnh Logo dưới dạng mã Base64 Data URI vào cột `app_info.logo_url` (LONGTEXT)
export const saveLogoFromBase64 = async (imageBase64, mimeType = "image/png") => {
  const dataUri = buildBase64DataUri(imageBase64, mimeType, 3 * 1024 * 1024);
  const prev = await getBrandingSettings();
  if (prev.logoUrl && prev.logoUrl.startsWith("/uploads/")) {
    removeUploadedLogoFile(prev.logoUrl);
  }
  return saveBrandingSettings({ logoUrl: dataUri });
};

// Lưu trực tiếp ảnh Sinh viên dưới dạng mã Base64 Data URI vào cột `students.avatar` (LONGTEXT)
export const saveStudentAvatarFromBase64 = (
  _studentCode,
  imageBase64,
  mimeType = "image/jpeg",
  prevAvatarUrl = ""
) => {
  const dataUri = buildBase64DataUri(imageBase64, mimeType, 3 * 1024 * 1024);
  if (prevAvatarUrl && prevAvatarUrl.startsWith("/uploads/")) {
    removeUploadedLogoFile(prevAvatarUrl);
  }
  return dataUri;
};
