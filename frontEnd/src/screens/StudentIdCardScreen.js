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

const getStatusBadge = (status) => {
  if (status === "graduated") {
    return { label: "TỐT NGHIỆP", bg: "#eff6ff", text: "#1d4ed8", dot: "#3b82f6" };
  }
  if (status === "on_leave") {
    return { label: "BẢO LƯU", bg: "#fffbeb", text: "#b45309", dot: "#f59e0b" };
  }
  return { label: "ĐANG HỌC", bg: "#ecfdf5", text: "#047857", dot: "#10b981" };
};

export default function StudentIdCardScreen({ navigation }) {
  const { user, updateUser } = useAuth();
  const { branding } = useBranding();
  const [currentStudent, setCurrentStudent] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // false = Thẻ dọc chuẩn | true = Thẻ ngang xoay 90° dọc màn hình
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

  // Tính kích thước chuẩn thẻ CR80 (~1.60:1) vừa khít tuyệt đối vùng hiển thị sau khi xoay 90°
  const stageW = stageSize.width || 360;
  const stageH = stageSize.height || 540;
  const maxVisualW = Math.max(250, stageW - 18);
  const maxVisualH = Math.max(380, stageH - 16);

  let cardW = Math.min(maxVisualH, 540);
  let cardH = Math.round(cardW / 1.6);
  if (cardH > maxVisualW) {
    cardH = maxVisualW;
    cardW = Math.round(cardH * 1.6);
  }

  const isCompact = cardH < 290;
  const headerH = isCompact ? 50 : 58;
  const bodyPad = isCompact ? 12 : 16;
  const bodyInnerH = cardH - headerH - 5 - bodyPad * 2;
  const photoH = Math.max(108, Math.min(Math.round(bodyInnerH * 0.94), 170));
  const photoW = Math.round(photoH * 0.76);
  const barcodeMaxW = Math.max(180, cardW - photoW - bodyPad * 2 - 44);
  const barcodeHeight = isCompact ? 38 : 48;

  const statusMeta = getStatusBadge(currentStudent.status);
  const avatarUri =
    currentStudent.avatar ||
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150";

  return (
    <View style={{ flex: 1, backgroundColor: "#eef2f7", paddingHorizontal: 12, paddingVertical: 10 }}>
      {/* Vùng hiển thị thẻ cố định (không cuộn) */}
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
          /* CHẾ ĐỘ 1: THẺ DỌC CHUẨN — BARCODE TỰ CO GIÃN VỪA CHIỀU NGANG */
          <View style={{ width: "100%", maxWidth: 384, alignItems: "center" }}>
            <Text className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 text-center">
              Xuất trình thẻ khi vào cổng & điểm danh sự kiện
            </Text>

            <View
              style={{
                width: "100%",
                backgroundColor: "#ffffff",
                borderRadius: 24,
                overflow: "hidden",
                borderWidth: 1,
                borderColor: "#dbe3ee",
                shadowColor: "#0f172a",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.1,
                shadowRadius: 16,
                elevation: 6,
              }}
            >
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
                    <Text
                      className="text-base font-extrabold text-slate-900 leading-5 mb-1.5"
                      numberOfLines={2}
                    >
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
          /* CHẾ ĐỘ 2: THẺ NGANG CHUẨN THẺ TỪ ĐẠI HỌC (XOAY 90° DỌC THÂN MÁY — SANG, THOÁNG, SẮC NÉT) */
          <View
            style={{
              width: cardW,
              height: cardH,
              transform: [{ rotate: `${rotateDirection}deg` }],
              backgroundColor: "#ffffff",
              borderRadius: 22,
              overflow: "hidden",
              borderWidth: 1,
              borderColor: "#cbd5e1",
              shadowColor: "#0f172a",
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.16,
              shadowRadius: 20,
              elevation: 8,
            }}
          >
            {/* Họa tiết nền mờ tinh tế góc phải dưới */}
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                right: -36,
                bottom: -36,
                width: 140,
                height: 140,
                borderRadius: 70,
                backgroundColor: "rgba(37, 99, 235, 0.05)",
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                right: 32,
                bottom: -52,
                width: 96,
                height: 96,
                borderRadius: 48,
                backgroundColor: "rgba(14, 165, 233, 0.06)",
              }}
            />

            {/* Header Thẻ ngang (Xanh đậm hiện đại) */}
            <View
              style={{
                height: headerH,
                backgroundColor: "#1e3a8a",
                paddingHorizontal: 18,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottomWidth: 2,
                borderBottomColor: "#3b82f6",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", flex: 1, paddingRight: 12 }}>
                <AppLogo
                  branding={branding}
                  size={isCompact ? 32 : 38}
                  fallbackBg="rgba(255,255,255,0.16)"
                  style={{ marginRight: 11 }}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: "#ffffff",
                      fontWeight: "900",
                      fontSize: isCompact ? 11 : 13,
                      letterSpacing: 0.6,
                      textTransform: "uppercase",
                    }}
                    numberOfLines={1}
                  >
                    {branding?.schoolName || "TRƯỜNG ĐẠI HỌC"}
                  </Text>
                  <Text
                    style={{
                      color: "#bfdbfe",
                      fontSize: isCompact ? 9.5 : 10.5,
                      fontWeight: "700",
                      marginTop: 1,
                    }}
                    numberOfLines={1}
                  >
                    {branding?.facultyName || "KHOA CÔNG NGHỆ THÔNG TIN"}
                  </Text>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: "rgba(255,255,255,0.14)",
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.25)",
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 10,
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: statusMeta.dot,
                    marginRight: 5,
                  }}
                />
                <Text
                  style={{
                    color: "#ffffff",
                    fontSize: isCompact ? 9 : 10,
                    fontWeight: "800",
                    letterSpacing: 0.5,
                  }}
                >
                  THẺ SINH VIÊN
                </Text>
              </View>
            </View>

            {/* Thân Thẻ ngang thoáng đãng: Trái Ảnh 3x4 | Phải Thông tin + Barcode sắc nét */}
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                padding: bodyPad,
                alignItems: "center",
              }}
            >
              {/* Cột Trái: Khung ảnh 3:4 kèm nhãn trạng thái gắn gọn ở đáy khung ảnh */}
              <TouchableOpacity
                activeOpacity={canUploadAvatar ? 0.85 : 1}
                disabled={!canUploadAvatar || uploadingPhoto}
                onPress={handleUploadCardPhoto}
                style={{
                  width: photoW,
                  height: photoH,
                  borderRadius: 14,
                  overflow: "hidden",
                  borderWidth: 2,
                  borderColor: "#dbeafe",
                  backgroundColor: "#f8fafc",
                  marginRight: isCompact ? 14 : 18,
                  position: "relative",
                }}
              >
                <Image
                  source={{ uri: avatarUri }}
                  resizeMode="cover"
                  style={{ width: "100%", height: "100%" }}
                />

                {/* Dải trạng thái tinh tế ở đáy ảnh */}
                <View
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: "rgba(15, 23, 42, 0.72)",
                    paddingVertical: 3,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontSize: 8.5, fontWeight: "800", color: "#ffffff", letterSpacing: 0.5 }}>
                    {statusMeta.label}
                  </Text>
                </View>

                {canUploadAvatar && (
                  <View
                    style={{
                      position: "absolute",
                      right: 5,
                      top: 5,
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: "rgba(37, 99, 235, 0.92)",
                      borderWidth: 1.5,
                      borderColor: "#ffffff",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {uploadingPhoto ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Ionicons name="camera" size={12} color="#ffffff" />
                    )}
                  </View>
                )}
              </TouchableOpacity>

              {/* Cột Phải: Thông tin định danh + Khung Barcode rộng sạch sẽ */}
              <View style={{ flex: 1, height: photoH, justifyContent: "space-between" }}>
                {/* Khối thông tin sinh viên */}
                <View>
                  <Text
                    style={{
                      fontSize: isCompact ? 8.5 : 9.5,
                      fontWeight: "700",
                      color: "#94a3b8",
                      textTransform: "uppercase",
                      letterSpacing: 0.6,
                    }}
                  >
                    Họ và tên sinh viên
                  </Text>
                  <Text
                    style={{
                      fontSize: isCompact ? 15 : 18,
                      fontWeight: "900",
                      color: "#0f172a",
                      marginTop: 1,
                    }}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {currentStudent.fullName}
                  </Text>

                  {/* Hàng Chip MSSV + Lớp */}
                  <View style={{ flexDirection: "row", alignItems: "center", marginTop: isCompact ? 5 : 7 }}>
                    <View
                      style={{
                        backgroundColor: "#eff6ff",
                        borderWidth: 1,
                        borderColor: "#bfdbfe",
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 8,
                        marginRight: 8,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: isCompact ? 11 : 12.5,
                          fontWeight: "900",
                          color: "#1d4ed8",
                          letterSpacing: 0.5,
                        }}
                      >
                        {currentStudent.studentCode}
                      </Text>
                    </View>
                    <View
                      style={{
                        backgroundColor: "#f1f5f9",
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 8,
                        flexShrink: 1,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: isCompact ? 10 : 11,
                          fontWeight: "700",
                          color: "#334155",
                        }}
                        numberOfLines={1}
                      >
                        {currentStudent.className} • {currentStudent.courseYear}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={{
                      fontSize: isCompact ? 10 : 11,
                      fontWeight: "600",
                      color: "#64748b",
                      marginTop: isCompact ? 4 : 6,
                    }}
                    numberOfLines={1}
                  >
                    Chuyên ngành: <Text style={{ color: "#334155", fontWeight: "700" }}>{currentStudent.major}</Text>
                  </Text>
                </View>

                {/* Khung Barcode sắc nét (không kéo méo, tự co vừa khít khi MSSV dài) */}
                <View
                  style={{
                    backgroundColor: "#f8fafc",
                    borderWidth: 1,
                    borderColor: "#e2e8f0",
                    borderRadius: 12,
                    paddingVertical: isCompact ? 4 : 6,
                    paddingHorizontal: 10,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <BarcodeView
                    value={currentStudent.studentCode}
                    height={barcodeHeight}
                    narrowWidth={2.2}
                    wideWidth={5.5}
                    maxWidth={barcodeMaxW}
                    fillWidth={false}
                    showLabel={true}
                  />
                </View>
              </View>
            </View>

            {/* Viền trang trí mảnh 3 màu dưới đáy thẻ (tiết kiệm tối đa không gian dọc) */}
            <View style={{ height: 5, flexDirection: "row" }}>
              <View style={{ flex: 2, backgroundColor: "#1d4ed8" }} />
              <View style={{ flex: 1, backgroundColor: "#0ea5e9" }} />
              <View style={{ flex: 1, backgroundColor: "#10b981" }} />
            </View>
          </View>
        )}
      </View>

      {/* Thanh nút điều khiển gọn cố định ở đáy (không cuộn) */}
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
            backgroundColor: landscapeMode ? "#0f172a" : "#2563eb",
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
