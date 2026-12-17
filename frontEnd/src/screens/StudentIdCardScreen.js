import React, { useState, useEffect } from "react";
import { View, Text, Image, ActivityIndicator, TouchableOpacity, Alert } from "react-native";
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

  return (
    <View className="flex-1 bg-slate-100 items-center justify-center px-4">
      <Text className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">
        Xuất trình thẻ khi vào cổng & điểm danh sự kiện
      </Text>

      {/* THẺ SINH VIÊN */}
      <View className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-xl border border-slate-200">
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
              <Text className="text-white font-extrabold text-sm uppercase tracking-wide" numberOfLines={1}>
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
          <View className="flex-row mb-5">
            <TouchableOpacity
              activeOpacity={canUploadAvatar ? 0.8 : 1}
              disabled={!canUploadAvatar || uploadingPhoto}
              onPress={handleUploadCardPhoto}
              style={{ position: "relative", marginRight: 16 }}
            >
              <Image
                source={{
                  uri:
                    currentStudent.avatar ||
                    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
                }}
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

            <View className="flex-1 justify-center space-y-1">
              <Text className="text-[10px] font-bold text-slate-400 uppercase">
                Họ và tên / Full Name
              </Text>
              <Text className="text-base font-extrabold text-slate-900 leading-5 mb-1.5">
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
              <Text className="text-xs font-semibold text-slate-700">
                {currentStudent.major}
              </Text>

              <Text className="text-[10px] font-bold text-slate-400 uppercase mt-1">
                Khóa học / Academic Year
              </Text>
              <Text className="text-xs font-semibold text-slate-700">
                {currentStudent.courseYear}
              </Text>
            </View>
          </View>

          {/* VÙNG MÃ VẠCH */}
          <View className="bg-slate-50 p-3 rounded-2xl border border-slate-100 items-center justify-center">
            <BarcodeView
              value={currentStudent.studentCode}
              height={50}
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

      {canUploadAvatar && (
        <TouchableOpacity
          disabled={uploadingPhoto}
          onPress={handleUploadCardPhoto}
          activeOpacity={0.85}
          style={{
            marginTop: 14,
            backgroundColor: "#eff6ff",
            borderWidth: 1,
            borderColor: "#bfdbfe",
            paddingHorizontal: 18,
            paddingVertical: 10,
            borderRadius: 14,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Ionicons name="cloud-upload-outline" size={16} color="#2563eb" />
          <Text style={{ fontSize: 12, fontWeight: "700", color: "#2563eb", marginLeft: 6 }}>
            {uploadingPhoto ? "Đang tải ảnh lên..." : "Tải lên / Đổi ảnh thẻ sinh viên"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
