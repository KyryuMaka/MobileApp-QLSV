import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import TextInput from "../components/AppTextInput";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { promptPickStudentPhoto } from "../utils/studentPhotoPicker";
import {
  fetchClasses,
  fetchEmailDomains,
  createStudent,
  updateStudent,
  hasPermission,
} from "../services/api";

const COUNTRY_CODES = [
  { code: "+84", flag: "🇻🇳", name: "Việt Nam" },
  { code: "+1", flag: "🇺🇸", name: "Hoa Kỳ / Canada" },
  { code: "+81", flag: "🇯🇵", name: "Nhật Bản" },
  { code: "+82", flag: "🇰🇷", name: "Hàn Quốc" },
  { code: "+65", flag: "🇸🇬", name: "Singapore" },
  { code: "+61", flag: "🇦🇺", name: "Úc (Australia)" },
  { code: "+44", flag: "🇬🇧", name: "Vương quốc Anh" },
  { code: "+66", flag: "🇹🇭", name: "Thái Lan" },
  { code: "+856", flag: "🇱🇦", name: "Lào" },
  { code: "+855", flag: "🇰🇭", name: "Campuchia" },
];

// Bỏ dấu tiếng Việt để ghép email tự động (Nguyễn Văn An -> an)
const removeVietnameseTones = (str = "") =>
  str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .trim();

const buildStudentEmail = (fullName, studentCode, domain) => {
  const cleanName = removeVietnameseTones(fullName);
  const parts = cleanName.split(/\s+/).filter(Boolean);
  const givenName = (parts[parts.length - 1] || "").toLowerCase();
  const cleanCode = (studentCode || "").trim().replace(/\s+/g, "").toLowerCase();
  if (!givenName && !cleanCode) return "";
  return `${givenName}${cleanCode}@st.${domain || "university.edu.vn"}`;
};

// Tự động định dạng ngày sinh DD/MM/YYYY khi nhập (01012000 -> 01/01/2000)
const formatDobInput = (raw = "") => {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

// Chuyển YYYY-MM-DD (MySQL) -> DD/MM/YYYY (hiển thị Form)
const isoToVN = (iso = "") => {
  if (!iso) return "";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(iso)) return iso;
  const parts = String(iso).slice(0, 10).split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

// Chuyển DD/MM/YYYY -> YYYY-MM-DD và kiểm tra ngày hợp lệ thực tế
const vnToIsoValidated = (vn = "") => {
  const match = vn.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const dd = Number(match[1]);
  const mm = Number(match[2]);
  const yyyy = Number(match[3]);
  if (yyyy < 1950 || yyyy > 2026 || mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
  const test = new Date(yyyy, mm - 1, dd);
  if (
    test.getFullYear() !== yyyy ||
    test.getMonth() !== mm - 1 ||
    test.getDate() !== dd
  ) {
    return null;
  }
  return `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
};

// Định dạng SĐT cố định 10 số theo tỷ lệ 4 - 3 - 3 (VD: 0123 456 789)
const formatPhone433 = (raw = "") => {
  const digits = raw.replace(/\D/g, "").slice(0, 10);
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
};

// Tách mã quốc gia + 10 số từ dữ liệu cũ khi Sửa
const parseExistingPhone = (phone = "") => {
  const trimmed = (phone || "").trim();
  const matchedCountry = COUNTRY_CODES.find((c) => trimmed.startsWith(c.code));
  if (matchedCountry) {
    const rest = trimmed.slice(matchedCountry.code.length);
    return { countryCode: matchedCountry.code, localDigits: rest.replace(/\D/g, "").slice(0, 10) };
  }
  return { countryCode: "+84", localDigits: trimmed.replace(/\D/g, "").slice(0, 10) };
};

export default function StudentFormScreen({ route, navigation }) {
  const { user } = useAuth();
  const { mode = "create", student = {} } = route.params || {};
  const initialPhone = parseExistingPhone(student.phone);
  const canUploadStudentAvatar = hasPermission(user?.role, "student.upload_avatar");

  const [classes, setClasses] = useState([]);
  const [activeDomain, setActiveDomain] = useState("university.edu.vn");
  const [submitting, setSubmitting] = useState(false);
  const [avatarPreviewUri, setAvatarPreviewUri] = useState(student.avatar || "");
  const [avatarBase64, setAvatarBase64] = useState(null);
  const [avatarMimeType, setAvatarMimeType] = useState("image/jpeg");

  // Modal chọn Lớp có tìm kiếm
  const [classModalVisible, setClassModalVisible] = useState(false);
  const [classSearch, setClassSearch] = useState("");

  // Modal chọn Quốc gia SĐT
  const [countryModalVisible, setCountryModalVisible] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [countryCode, setCountryCode] = useState(initialPhone.countryCode);

  const [form, setForm] = useState({
    studentCode: student.studentCode || "",
    fullName: student.fullName || "",
    gender: student.gender || "Nam",
    dobDisplay: student.dob ? isoToVN(student.dob) : "",
    email: student.email || "",
    phoneDisplay: formatPhone433(initialPhone.localDigits),
    address: student.address || "",
    classId: student.classId || "",
    status: student.status || "active",
  });

  useEffect(() => {
    Promise.all([fetchClasses(), fetchEmailDomains().catch(() => [])]).then(
      ([clsData, domData]) => {
        setClasses(clsData);
        if (!student.classId && clsData.length > 0) {
          setForm((prev) => ({ ...prev, classId: clsData[0].id }));
        }
        const defaultDom =
          domData.find((d) => d.isDefault)?.domain ||
          domData[0]?.domain ||
          "university.edu.vn";
        setActiveDomain(defaultDom);
      }
    );
  }, []);

  // Tự động sinh email theo công thức: Tên + MSSV + @st.<domain> khi thêm mới
  useEffect(() => {
    if (mode !== "create") return;
    const autoEmail = buildStudentEmail(form.fullName, form.studentCode, activeDomain);
    setForm((prev) => (prev.email === autoEmail ? prev : { ...prev, email: autoEmail }));
  }, [form.fullName, form.studentCode, activeDomain, mode]);

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === form.classId) || null,
    [classes, form.classId]
  );

  const selectedCountry = useMemo(
    () => COUNTRY_CODES.find((c) => c.code === countryCode) || COUNTRY_CODES[0],
    [countryCode]
  );

  const filteredClasses = useMemo(() => {
    const q = classSearch.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (c) =>
        (c.className || "").toLowerCase().includes(q) ||
        (c.major || "").toLowerCase().includes(q) ||
        (c.courseYear || "").toLowerCase().includes(q) ||
        (c.advisor || "").toLowerCase().includes(q)
    );
  }, [classes, classSearch]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRY_CODES;
    return COUNTRY_CODES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.includes(q)
    );
  }, [countrySearch]);

  const phoneDigitsCount = form.phoneDisplay.replace(/\D/g, "").length;

  const handleSubmit = async () => {
    if (!form.studentCode.trim() || !form.fullName.trim()) {
      Alert.alert("Thiếu thông tin", "Mã sinh viên và họ tên không được để trống!");
      return;
    }

    if (!form.classId) {
      Alert.alert("Thiếu thông tin", "Vui lòng chọn Lớp sinh hoạt!");
      return;
    }

    let dobIso = null;
    if (form.dobDisplay.trim()) {
      dobIso = vnToIsoValidated(form.dobDisplay);
      if (!dobIso) {
        Alert.alert(
          "Ngày sinh không hợp lệ",
          "Vui lòng nhập ngày sinh đúng định dạng DD/MM/YYYY (VD: 01/01/2004)."
        );
        return;
      }
    }

    const rawPhoneDigits = form.phoneDisplay.replace(/\D/g, "");
    if (rawPhoneDigits.length > 0 && rawPhoneDigits.length !== 10) {
      Alert.alert(
        "Số điện thoại chưa đủ 10 số",
        "Số điện thoại phải gồm đúng 10 chữ số (VD: 0123 456 789)."
      );
      return;
    }

    const finalEmail =
      form.email.trim() ||
      buildStudentEmail(form.fullName, form.studentCode, activeDomain);

    const formattedPhone =
      rawPhoneDigits.length === 10
        ? `${countryCode} ${formatPhone433(rawPhoneDigits)}`
        : "";

    const payload = {
      studentCode: form.studentCode.trim().toUpperCase(),
      fullName: form.fullName.trim(), // Giữ nguyên tiếng Việt có dấu UTF-8
      gender: form.gender,
      dob: dobIso || "2004-01-01",
      email: finalEmail,
      phone: formattedPhone,
      address: form.address.trim(),
      classId: form.classId,
      status: form.status,
      ...(avatarBase64 ? { avatarBase64, avatarMimeType } : {}),
    };

    setSubmitting(true);
    try {
      if (mode === "create") {
        await createStudent(payload);
      } else {
        await updateStudent(student.id, payload);
      }
      Alert.alert(
        "Thành công",
        mode === "create"
          ? `Đã thêm sinh viên ${payload.fullName}!\nEmail: ${payload.email}\nTài khoản đăng nhập: ${payload.studentCode}\nMật khẩu mặc định: ${payload.studentCode}`
          : "Đã cập nhật hồ sơ sinh viên!",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      Alert.alert("Lỗi", err?.message || "Không thể lưu thông tin sinh viên.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#f8fafc" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <ScrollView className="flex-1 p-4" keyboardShouldPersistTaps="handled">
        <View className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          {/* 0. Ảnh sinh viên (Phân quyền: student.upload_avatar) */}
          {canUploadStudentAvatar && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#f8fafc",
                borderWidth: 1,
                borderColor: "#e2e8f0",
                borderRadius: 16,
                padding: 12,
                marginBottom: 14,
              }}
            >
              <Image
                source={{
                  uri:
                    avatarPreviewUri ||
                    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
                }}
                style={{
                  width: 60,
                  height: 76,
                  borderRadius: 12,
                  backgroundColor: "#e2e8f0",
                  marginRight: 12,
                }}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: "800", color: "#0f172a" }}>
                  Ảnh hồ sơ / Thẻ sinh viên
                </Text>
                <Text style={{ fontSize: 11, color: "#64748b", marginTop: 2, marginBottom: 8 }}>
                  {avatarBase64 ? "Đã chọn ảnh mới (sẽ lưu khi nhấn Lưu)" : "Tải ảnh 3x4 từ thư viện hoặc chụp mới"}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    promptPickStudentPhoto((asset) => {
                      setAvatarPreviewUri(asset.uri);
                      setAvatarBase64(asset.base64 || null);
                      setAvatarMimeType(asset.mimeType || "image/jpeg");
                    })
                  }
                  style={{
                    alignSelf: "flex-start",
                    backgroundColor: "#eff6ff",
                    borderWidth: 1,
                    borderColor: "#bfdbfe",
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 10,
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <Ionicons name="camera-outline" size={14} color="#2563eb" />
                  <Text style={{ fontSize: 11, fontWeight: "700", color: "#2563eb", marginLeft: 5 }}>
                    {avatarBase64 ? "Đổi ảnh khác" : "Chọn / Chụp ảnh"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* 1. Mã sinh viên */}
          <View className="mb-3.5">
            <Text className="text-xs font-semibold text-slate-600 mb-1">
              Mã sinh viên <Text className="text-red-500">*</Text>
            </Text>
            <TextInput
              placeholder="VD: SV007"
              value={form.studentCode}
              onChangeText={(t) => handleChange("studentCode", t)}
              editable={mode === "create"}
              autoCapitalize="characters"
              autoCorrect={false}
              className={`border rounded-xl px-3 py-2.5 text-sm ${
                mode === "create"
                  ? "border-slate-200 bg-white text-slate-800"
                  : "border-slate-100 bg-slate-50 text-slate-500"
              }`}
            />
          </View>

          {/* 2. Họ và tên (Hỗ trợ đầy đủ gõ & lưu Tiếng Việt có dấu) */}
          <View className="mb-3.5">
            <Text className="text-xs font-semibold text-slate-600 mb-1">
              Họ và tên (Tiếng Việt có dấu) <Text className="text-red-500">*</Text>
            </Text>
            <TextInput
              placeholder="VD: Nguyễn Văn An"
              value={form.fullName}
              onChangeText={(t) => handleChange("fullName", t)}
              autoCapitalize="words"
              keyboardType="default"
              className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white text-slate-800"
            />
          </View>

          {/* 3. Lớp sinh hoạt (Thanh chọn Select kèm Search) */}
          <View className="mb-3.5">
            <Text className="text-xs font-semibold text-slate-600 mb-1">
              Lớp sinh hoạt (Ngành & Khóa) <Text className="text-red-500">*</Text>
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                setClassSearch("");
                setClassModalVisible(true);
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderWidth: 1,
                borderColor: "#cbd5e1",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 11,
                backgroundColor: "#ffffff",
              }}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                {selectedClass ? (
                  <>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: "#0f172a" }}>
                      {selectedClass.className} • {selectedClass.major}
                    </Text>
                    <Text style={{ fontSize: 11, color: "#64748b", marginTop: 1 }}>
                      {selectedClass.courseYear} • CVHT: {selectedClass.advisor}
                    </Text>
                  </>
                ) : (
                  <Text style={{ fontSize: 13, color: "#94a3b8" }}>
                    Chọn lớp sinh hoạt...
                  </Text>
                )}
              </View>
              <Ionicons name="chevron-down" size={18} color="#475569" />
            </TouchableOpacity>
          </View>

          {/* 4. Giới tính */}
          <View className="mb-3.5">
            <Text className="text-xs font-semibold text-slate-600 mb-1.5">Giới tính</Text>
            <View className="flex-row">
              {["Nam", "Nữ", "Khác"].map((g) => {
                const active = form.gender === g;
                return (
                  <TouchableOpacity
                    key={g}
                    onPress={() => handleChange("gender", g)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 12,
                      marginRight: 8,
                      borderWidth: 1,
                      backgroundColor: active ? "#eff6ff" : "#ffffff",
                      borderColor: active ? "#2563eb" : "#e2e8f0",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: active ? "#2563eb" : "#475569",
                      }}
                    >
                      {g}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 5. Ngày sinh (Tự thêm dấu / và định dạng DD/MM/YYYY) */}
          <View className="mb-3.5">
            <Text className="text-xs font-semibold text-slate-600 mb-1">
              Ngày sinh (DD/MM/YYYY)
            </Text>
            <TextInput
              placeholder="VD: nhập 01012004 → 01/01/2004"
              keyboardType="number-pad"
              maxLength={10}
              value={form.dobDisplay}
              onChangeText={(t) => handleChange("dobDisplay", formatDobInput(t))}
              className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white text-slate-800"
            />
          </View>

          {/* 6. Email tự động (Tên + MSSV + @st.<domain phần mềm>) */}
          <View className="mb-3.5">
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
              <Text className="text-xs font-semibold text-slate-600">
                Email sinh viên (Tự động)
              </Text>
              <TouchableOpacity
                onPress={() =>
                  handleChange(
                    "email",
                    buildStudentEmail(form.fullName, form.studentCode, activeDomain)
                  )
                }
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#2563eb" }}>
                  Tạo theo @st.{activeDomain}
                </Text>
              </TouchableOpacity>
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                borderWidth: 1,
                borderColor: "#bfdbfe",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                backgroundColor: "#eff6ff",
              }}
            >
              <Ionicons name="mail-outline" size={16} color="#2563eb" />
              <TextInput
                placeholder={`ten+mssv@st.${activeDomain}`}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={mode !== "create"}
                value={form.email}
                onChangeText={(t) => handleChange("email", t)}
                style={{
                  flex: 1,
                  marginLeft: 8,
                  fontSize: 13,
                  fontWeight: "700",
                  color: "#1d4ed8",
                }}
              />
            </View>
            <Text style={{ fontSize: 10, color: "#64748b", marginTop: 4 }}>
              Công thức: Tên + MSSV + @st.{activeDomain} (Domain chỉnh ở mục Cài đặt IT)
            </Text>
          </View>

          {/* 7. Số điện thoại (Chọn quốc gia bên trái + 10 số cố định tách 4 - 3 - 3) */}
          <View className="mb-3.5">
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <Text className="text-xs font-semibold text-slate-600">Số điện thoại</Text>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color:
                    phoneDigitsCount === 10
                      ? "#059669"
                      : phoneDigitsCount > 0
                      ? "#d97706"
                      : "#94a3b8",
                }}
              >
                {phoneDigitsCount === 10 ? "✓ 10/10 số" : `${phoneDigitsCount}/10 số`}
              </Text>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center" }}>
              {/* Thanh chọn Quốc gia */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setCountrySearch("");
                  setCountryModalVisible(true);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  paddingVertical: 11,
                  backgroundColor: "#f8fafc",
                  marginRight: 8,
                }}
              >
                <Text style={{ fontSize: 15 }}>{selectedCountry.flag}</Text>
                <Text style={{ fontSize: 13, fontWeight: "700", color: "#0f172a", marginLeft: 5, marginRight: 3 }}>
                  {selectedCountry.code}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#64748b" />
              </TouchableOpacity>

              {/* Ô nhập SĐT cố định 10 chữ số, tự tách 4-3-3 */}
              <TextInput
                placeholder="0123 456 789"
                keyboardType="number-pad"
                maxLength={12} // 10 chữ số + 2 dấu cách
                value={form.phoneDisplay}
                onChangeText={(t) => handleChange("phoneDisplay", formatPhone433(t))}
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  fontWeight: "600",
                  color: "#0f172a",
                  backgroundColor: "#ffffff",
                }}
              />
            </View>
          </View>

          {/* 8. Địa chỉ */}
          <View className="mb-3.5">
            <Text className="text-xs font-semibold text-slate-600 mb-1">Địa chỉ thường trú</Text>
            <TextInput
              placeholder="VD: Quận Bình Thạnh, TP. Hồ Chí Minh"
              value={form.address}
              onChangeText={(t) => handleChange("address", t)}
              className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white text-slate-800"
            />
          </View>

          {/* 9. Trạng thái sinh viên */}
          <View className="mb-2">
            <Text className="text-xs font-semibold text-slate-600 mb-2">Trạng thái</Text>
            <View className="flex-row">
              {[
                { key: "active", label: "Đang học" },
                { key: "on_leave", label: "Bảo lưu" },
                { key: "graduated", label: "Tốt nghiệp" },
              ].map((st) => {
                const active = form.status === st.key;
                return (
                  <TouchableOpacity
                    key={st.key}
                    onPress={() => handleChange("status", st.key)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 12,
                      marginRight: 8,
                      borderWidth: 1,
                      backgroundColor: active ? "#eff6ff" : "#ffffff",
                      borderColor: active ? "#2563eb" : "#e2e8f0",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: active ? "#2563eb" : "#475569",
                      }}
                    >
                      {st.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={submitting}
          className="bg-blue-600 rounded-xl py-4 items-center justify-center mt-5 mb-10 shadow-md shadow-blue-500/30"
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-white font-bold text-base">
              {mode === "create" ? "Thêm sinh viên" : "Lưu thay đổi"}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Modal Select Lớp Sinh Hoạt có Search */}
      <Modal
        visible={classModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setClassModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "82%" }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 10 }}>
              Chọn Lớp Sinh Hoạt
            </Text>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#f1f5f9",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 9,
                marginBottom: 12,
              }}
            >
              <Ionicons name="search" size={16} color="#64748b" />
              <TextInput
                value={classSearch}
                onChangeText={setClassSearch}
                placeholder="Tìm tên lớp, chuyên ngành, khóa hoặc CVHT..."
                placeholderTextColor="#94a3b8"
                style={{ flex: 1, marginLeft: 8, fontSize: 13, color: "#0f172a" }}
              />
              {classSearch.length > 0 && (
                <TouchableOpacity onPress={() => setClassSearch("")}>
                  <Ionicons name="close-circle" size={16} color="#94a3b8" />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView style={{ maxHeight: 340 }} keyboardShouldPersistTaps="handled">
              {filteredClasses.length === 0 ? (
                <Text style={{ fontSize: 13, color: "#94a3b8", textAlign: "center", paddingVertical: 24 }}>
                  Không tìm thấy lớp phù hợp.
                </Text>
              ) : (
                filteredClasses.map((cls) => {
                  const active = form.classId === cls.id;
                  return (
                    <TouchableOpacity
                      key={cls.id}
                      onPress={() => {
                        handleChange("classId", cls.id);
                        setClassModalVisible(false);
                      }}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: 12,
                        borderRadius: 12,
                        marginBottom: 8,
                        borderWidth: 1,
                        borderColor: active ? "#2563eb" : "#e2e8f0",
                        backgroundColor: active ? "#eff6ff" : "#ffffff",
                      }}
                    >
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={{ fontSize: 13, fontWeight: "700", color: active ? "#1d4ed8" : "#0f172a" }}>
                          {cls.className} • {cls.major}
                        </Text>
                        <Text style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                          {cls.courseYear} • CVHT: {cls.advisor}
                        </Text>
                      </View>
                      {active && <Ionicons name="checkmark-circle" size={20} color="#2563eb" />}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            <TouchableOpacity
              onPress={() => setClassModalVisible(false)}
              style={{ marginTop: 10, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center" }}
            >
              <Text style={{ fontWeight: "700", color: "#475569" }}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Select Mã Quốc Gia SĐT */}
      <Modal
        visible={countryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCountryModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "78%" }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 10 }}>
              Chọn Mã Quốc Gia
            </Text>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#f1f5f9",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 9,
                marginBottom: 12,
              }}
            >
              <Ionicons name="search" size={16} color="#64748b" />
              <TextInput
                value={countrySearch}
                onChangeText={setCountrySearch}
                placeholder="Tìm tên nước hoặc mã vùng (+84, +81...)"
                placeholderTextColor="#94a3b8"
                style={{ flex: 1, marginLeft: 8, fontSize: 13, color: "#0f172a" }}
              />
            </View>

            <ScrollView style={{ maxHeight: 320 }} keyboardShouldPersistTaps="handled">
              {filteredCountries.map((c) => {
                const active = countryCode === c.code;
                return (
                  <TouchableOpacity
                    key={c.code}
                    onPress={() => {
                      setCountryCode(c.code);
                      setCountryModalVisible(false);
                    }}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingVertical: 11,
                      paddingHorizontal: 12,
                      borderRadius: 12,
                      marginBottom: 6,
                      backgroundColor: active ? "#eff6ff" : "#f8fafc",
                      borderWidth: 1,
                      borderColor: active ? "#2563eb" : "#e2e8f0",
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Text style={{ fontSize: 18, marginRight: 10 }}>{c.flag}</Text>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: active ? "#1d4ed8" : "#0f172a" }}>
                        {c.name}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: "800", color: active ? "#2563eb" : "#475569" }}>
                      {c.code}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              onPress={() => setCountryModalVisible(false)}
              style={{ marginTop: 10, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center" }}
            >
              <Text style={{ fontWeight: "700", color: "#475569" }}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}
