import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useBranding } from "../context/BrandingContext";
import { fetchStudentById, hasPermission, uploadStudentAvatar } from "../services/api";
import { promptPickStudentPhoto } from "../utils/studentPhotoPicker";
import BarcodeView from "../components/BarcodeView";
import AppLogo from "../components/AppLogo";

export default function StudentIdCardScreen({ navigation }) {
  const { user, updateUser } = useAuth();
  const { branding } = useBranding();
  const [currentStudent, setCurrentStudent] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Chế độ xem: false = Thẻ dọc chuẩn (barcode tự co giãn theo chiều ngang) | true = Thẻ ngang xoay 90° dọc màn hình để xoay máy quét mã to rõ
  const [landscapeMode, setLandscapeMode] = useState(false);
  const [rotateDirection, setRotateDirection] = useState(90); // 90 | -90
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  const canUploadAvatar =
    Boolean(currentStudent?.id) &&
    hasPermission(user?.role, "student.upload_avatar") &&
    (user?.role !== "student" || user?.studentId === currentStudent?.id);

  const handleUploadCardPhoto = () => {
    if (!canUploadAvatar || uploadingPhoto) return;
    promptPickStudentPhoto(async (asset) => {
      if (!asset?.base64) {
        Alert.alert("Lỗi ảnh", "Không đọc được dữ liệu ảnh. Vui lòng thử ảnh khác.");
        return;
      }
      setUploadingPhoto(true);
      try {
        const res = await uploadStudentAvatar(currentStudent.id, {
          imageBase64: asset.base64,
          mimeType: asset.mimeType || "image/jpeg",
        });
        if (!res.success) {
          Alert.alert("Không thể tải ảnh", res.message);
          return;
        }
        if (res.student) {
          setCurrentStudent(res.student);
        } else if (res.avatar) {
          setCurrentStudent((prev) => (prev ? { ...prev, avatar: res.avatar } : prev));
        }
        if (user?.role === "student" && res.avatar) {
          updateUser({ avatar: res.avatar });
        }
        Alert.alert("Thành công", "Đã cập nhật ảnh Thẻ sinh viên điện tử!");
      } finally {
        setUploadingPhoto(false);
      }
    });
  };

  useEffect(() => {
    let mounted = true;
    const loadCardStudent = () => {
      fetchStudentById(user?.studentId || user?.studentCode || "stu1").then((data) => {
        if (mounted && data) setCurrentStudent(data);
      });
    };
    const unsubscribe = navigation?.addListener?.("focus", loadCardStudent);
    loadCardStudent();
    return () => {
      mounted = false;
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [navigation, user?.studentId, user?.studentCode, user?.avatar]);

  if (!currentStudent) {
    return (
      <View className="flex-1 bg-slate-100 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  // Tính kích thước Thẻ Ngang (trước khi xoay 90°) sao cho vừa khít hoàn toàn vùng hiển thị, không bao giờ tràn hay cuộn
  const maxVisualW = Math.max(240, (stageSize.width || 360) - 20);
  const maxVisualH = Math.max(360, (stageSize.height || 520) - 16);
  let landscapeW = Math.min(maxVisualH, 540);
  let landscapeH = Math.round(landscapeW / 1.58);
  if (landscapeH > maxVisualW) {
    landscapeH = maxVisualW;
    landscapeW = Math.round(landscapeH * 1.58);
  }
  const photoW = Math.max(76, Math.round(landscapeH * 0.34));
  const photoH = Math.round(photoW * 1.28);

  const avatarUri =
    currentStudent.avatar ||
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150";

  return (
    <View style={{ flex: 1, backgroundColor: "#f1f5f9", paddingHorizontal: 14, paddingVertical: 10 }}>
      {/* Vùng chứa thẻ cố định (không cuộn) */}
      <View
        style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0) {
            setStageSize((prev) =>
              Math.abs(prev.width - width) > 2 || Math.abs(prev.height - height) > 2
                ? { width, height }
                : prev
            );
          }
        }}
      >
        {!landscapeMode ? (
          /* CHẾ ĐỘ 1: THẺ CHUẨN DỌC MÀN HÌNH — BARCODE TỰ ĐỘNG CO GIÃN THEO CHIỀU NGANG */
          <View style={{ width: "100%", maxWidth: 384, alignItems: "center" }}>
            <Text className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 text-center">
              Xuất trình thẻ khi vào cổng & điểm danh sự kiện
            </Text>

            <View className="w-full bg-white rounded-3xl overflow-hidden shadow-xl border border-slate-200">
              {/* Header Thẻ */}
              <View className="bg-blue-700 px-5 py-4 flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 pr-2">
                  <AppLogo
                    branding={branding}
                    size={42}
                    fallbackBg="rgba(255,255,255,0.2)"
                    style={{ marginRight: 12 }}
                  />
                  <View className="flex-1">
                    <Text
                      className="text-white font-extrabold text-sm uppercase tracking-wide"
                      numberOfLines={1}
                    >
                      {branding?.schoolName || "Trường Đại Học"}
                    </Text>
                    <Text className="text-blue-100 text-[11px] font-medium" numberOfLines={1}>
                      {branding?.facultyName || "KHOA CÔNG NGHỆ THÔNG TIN"}
                    </Text>
                  </View>
                </View>
                <Ionicons name="wifi" size={20} color="#93c5fd" />
              </View>

              {/* Thân Thẻ */}
              <View className="p-5">
                <View className="flex-row mb-4">
                  <TouchableOpacity
                    activeOpacity={canUploadAvatar ? 0.8 : 1}
                    disabled={!canUploadAvatar || uploadingPhoto}
                    onPress={handleUploadCardPhoto}
                    style={{ position: "relative", marginRight: 16 }}
                  >
                    <Image
                      source={{ uri: avatarUri }}
                      className="w-24 h-32 rounded-2xl border-2 border-slate-200 bg-slate-50"
                    />
                    {canUploadAvatar && (
                      <View
                        style={{
                          position: "absolute",
                          right: 4,
                          bottom: 4,
                          width: 26,
                          height: 26,
                          borderRadius: 13,
                          backgroundColor: "#2563eb",
                          borderWidth: 2,
                          borderColor: "#ffffff",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {uploadingPhoto ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <Ionicons name="camera" size={13} color="#ffffff" />
                        )}
                      </View>
                    )}
                  </TouchableOpacity>

                  <View className="flex-1 justify-center">
                    <Text className="text-[10px] font-bold text-slate-400 uppercase">
                      Họ và tên / Full Name
                    </Text>
                    <Text className="text-base font-extrabold text-slate-900 leading-5 mb-1.5" numberOfLines={2}>
                      {currentStudent.fullName}
                    </Text>

                    <Text className="text-[10px] font-bold text-slate-400 uppercase">
                      Mã số sinh viên / ID
                    </Text>
                    <Text className="text-sm font-black text-blue-600 mb-1.5">
                      {currentStudent.studentCode}
                    </Text>

                    <Text className="text-[10px] font-bold text-slate-400 uppercase">
                      Chuyên ngành / Major
                    </Text>
                    <Text className="text-xs font-semibold text-slate-700" numberOfLines={1}>
                      {currentStudent.major}
                    </Text>

                    <Text className="text-[10px] font-bold text-slate-400 uppercase mt-1">
                      Khóa học / Lớp
                    </Text>
                    <Text className="text-xs font-semibold text-slate-700" numberOfLines={1}>
                      {currentStudent.courseYear} • {currentStudent.className}
                    </Text>
                  </View>
                </View>

                {/* VÙNG MÃ VẠCH TỰ ĐỘNG CO GIÃN VỪA KHÍT CHIỀU NGANG */}
                <View className="bg-slate-50 p-3 rounded-2xl border border-slate-100 items-center justify-center">
                  <BarcodeView
                    value={currentStudent.studentCode}
                    height={52}
                    narrowWidth={2}
                    wideWidth={5}
                    showLabel={true}
                  />
                </View>
              </View>

              {/* Footer Thẻ */}
              <View className="bg-slate-50 px-5 py-3 border-t border-slate-100 flex-row justify-between items-center">
                <Text className="text-[10px] text-slate-400 font-medium">
                  Thẻ sinh viên điện tử có giá trị như thẻ vật lý
                </Text>
                <View className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              </View>
            </View>
          </View>
        ) : (
          /* CHẾ ĐỘ 2: THẺ NGANG XOAY 90° DỌC MÀN HÌNH — SINH VIÊN XOAY NGANG MÁY ĐỂ QUÉT MÃ CỰC TO */
          <View
            style={{
              width: landscapeW,
              height: landscapeH,
              transform: [{ rotate: `${rotateDirection}deg` }],
              backgroundColor: "#ffffff",
              borderRadius: 22,
              overflow: "hidden",
              borderWidth: 1,
              borderColor: "#cbd5e1",
              elevation: 6,
            }}
          >
            {/* Header Thẻ ngang */}
            <View
              style={{
                backgroundColor: "#1d4ed8",
                paddingHorizontal: 16,
                paddingVertical: 10,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", flex: 1, paddingRight: 10 }}>
                <AppLogo
                  branding={branding}
                  size={34}
                  fallbackBg="rgba(255,255,255,0.2)"
                  style={{ marginRight: 10 }}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={{ color: "#ffffff", fontWeight: "800", fontSize: 12, textTransform: "uppercase" }}
                    numberOfLines={1}
                  >
                    {branding?.schoolName || "Trường Đại Học"}
                  </Text>
                  <Text style={{ color: "#dbeafe", fontSize: 10, fontWeight: "600" }} numberOfLines={1}>
                    {branding?.facultyName || "KHOA CÔNG NGHỆ THÔNG TIN"}
                  </Text>
                </View>
              </View>
              <View
                style={{
                  backgroundColor: "rgba(255,255,255,0.18)",
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 9999,
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <Ionicons name="card-outline" size={12} color="#ffffff" />
                <Text style={{ color: "#ffffff", fontSize: 10, fontWeight: "800", marginLeft: 4 }}>
                  THẺ SINH VIÊN
                </Text>
              </View>
            </View>

            {/* Thân Thẻ ngang (Trái: Ảnh 3x4 | Phải: Thông tin + Barcode rộng toàn khung) */}
            <View style={{ flex: 1, flexDirection: "row", padding: 14, alignItems: "center" }}>
              {/* Cột Ảnh thẻ */}
              <View style={{ alignItems: "center", marginRight: 14 }}>
                <TouchableOpacity
                  activeOpacity={canUploadAvatar ? 0.8 : 1}
                  disabled={!canUploadAvatar || uploadingPhoto}
                  onPress={handleUploadCardPhoto}
                  style={{ position: "relative" }}
                >
                  <Image
                    source={{ uri: avatarUri }}
                    style={{
                      width: photoW,
                      height: photoH,
                      borderRadius: 14,
                      borderWidth: 2,
                      borderColor: "#cbd5e1",
                      backgroundColor: "#f8fafc",
                    }}
                  />
                  {canUploadAvatar && (
                    <View
                      style={{
                        position: "absolute",
                        right: 4,
                        bottom: 4,
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: "#2563eb",
                        borderWidth: 2,
                        borderColor: "#ffffff",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Ionicons name="camera" size={12} color="#ffffff" />
                    </View>
                  )}
                </TouchableOpacity>
                <View
                  style={{
                    marginTop: 6,
                    backgroundColor: "#ecfdf5",
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 9999,
                  }}
                >
                  <Text style={{ fontSize: 9, fontWeight: "800", color: "#059669" }}>
                    {currentStudent.status === "graduated"
                      ? "TỐT NGHIỆP"
                      : currentStudent.status === "on_leave"
                      ? "BẢO LƯU"
                      : "ĐANG HỌC"}
                  </Text>
                </View>
              </View>

              {/* Cột Thông tin + Barcode ngang siêu rộng */}
              <View style={{ flex: 1, height: "100%", justifyContent: "space-between" }}>
                <View>
                  <Text style={{ fontSize: 9, fontWeight: "700", color: "#94a3b8", textTransform: "uppercase" }}>
                    Họ và tên / Full Name
                  </Text>
                  <Text
                    style={{ fontSize: 16, fontWeight: "900", color: "#0f172a", marginTop: 1 }}
                    numberOfLines={1}
                  >
                    {currentStudent.fullName}
                  </Text>

                  <View style={{ flexDirection: "row", marginTop: 6 }}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={{ fontSize: 9, fontWeight: "700", color: "#94a3b8", textTransform: "uppercase" }}>
                        MSSV
                      </Text>
                      <Text style={{ fontSize: 13, fontWeight: "900", color: "#2563eb" }} numberOfLines={1}>
                        {currentStudent.studentCode}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 9, fontWeight: "700", color: "#94a3b8", textTransform: "uppercase" }}>
                        Lớp • Khóa
                      </Text>
                      <Text style={{ fontSize: 11, fontWeight: "700", color: "#334155" }} numberOfLines={1}>
                        {currentStudent.className} • {currentStudent.courseYear}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={{ fontSize: 10, fontWeight: "600", color: "#64748b", marginTop: 4 }}
                    numberOfLines={1}
                  >
                    Ngành: {currentStudent.major}
                  </Text>
                </View>

                {/* Barcode siêu rộng vừa khít chiều ngang thẻ */}
                <View
                  style={{
                    backgroundColor: "#f8fafc",
                    borderWidth: 1,
                    borderColor: "#e2e8f0",
                    borderRadius: 12,
                    paddingVertical: 6,
                    paddingHorizontal: 8,
                    marginTop: 6,
                  }}
                >
                  <BarcodeView
                    value={currentStudent.studentCode}
                    height={Math.max(42, Math.round(landscapeH * 0.17))}
                    narrowWidth={2}
                    wideWidth={5}
                    maxWidth={Math.max(180, landscapeW - photoW - 64)}
                    fillWidth={true}
                    showLabel={true}
                  />
                </View>
              </View>
            </View>

            {/* Footer Thẻ ngang */}
            <View
              style={{
                backgroundColor: "#f8fafc",
                paddingHorizontal: 16,
                paddingVertical: 6,
                borderTopWidth: 1,
                borderTopColor: "#f1f5f9",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 9, color: "#64748b", fontWeight: "600" }}>
                Thẻ sinh viên điện tử • Xuất trình khi vào cổng & quét mã điểm danh
              </Text>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#10b981" }} />
            </View>
          </View>
        )}
      </View>

      {/* Thanh công cụ gọn cố định ở đáy (không cuộn) */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          paddingTop: 6,
          paddingBottom: 2,
        }}
      >
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setLandscapeMode((prev) => !prev)}
          style={{
            backgroundColor: landscapeMode ? "#1e293b" : "#2563eb",
            paddingHorizontal: 14,
            paddingVertical: 9,
            borderRadius: 12,
            flexDirection: "row",
            alignItems: "center",
            marginRight: 8,
          }}
        >
          <Ionicons
            name={landscapeMode ? "phone-portrait-outline" : "phone-landscape-outline"}
            size={15}
            color="#ffffff"
          />
          <Text style={{ fontSize: 12, fontWeight: "700", color: "#ffffff", marginLeft: 6 }}>
            {landscapeMode ? "Xem thẻ dọc" : "Xoay ngang quét mã"}
          </Text>
        </TouchableOpacity>

        {landscapeMode && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setRotateDirection((d) => (d === 90 ? -90 : 90))}
            style={{
              backgroundColor: "#ffffff",
              borderWidth: 1,
              borderColor: "#cbd5e1",
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              marginRight: canUploadAvatar ? 8 : 0,
            }}
          >
            <Ionicons name="sync-outline" size={15} color="#334155" />
            <Text style={{ fontSize: 12, fontWeight: "700", color: "#334155", marginLeft: 5 }}>
              Đổi chiều
            </Text>
          </TouchableOpacity>
        )}

        {canUploadAvatar && (
          <TouchableOpacity
            disabled={uploadingPhoto}
            onPress={handleUploadCardPhoto}
            activeOpacity={0.85}
            style={{
              backgroundColor: "#eff6ff",
              borderWidth: 1,
              borderColor: "#bfdbfe",
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <Ionicons name="camera-outline" size={15} color="#2563eb" />
            <Text style={{ fontSize: 12, fontWeight: "700", color: "#2563eb", marginLeft: 5 }}>
              {uploadingPhoto ? "Đang tải..." : "Đổi ảnh thẻ"}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
