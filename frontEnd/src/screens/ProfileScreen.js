import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Animated,
  TouchableOpacity,
  Image,
  Alert,
  Linking,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import TextInput from "../components/AppTextInput";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useBranding } from "../context/BrandingContext";
import AppLogo from "../components/AppLogo";
import { promptPickStudentPhoto } from "../utils/studentPhotoPicker";
import {
  fetchStudentById,
  fetchLecturers,
  fetchRolePermissions,
  hasPermission,
  changeUserPassword,
  updateOwnContactInfo,
  uploadStudentAvatar,
} from "../services/api";

const getRoleStyle = (role) => {
  switch (role) {
    case "super_admin":
      return {
        label: "Quản trị Hệ thống • IT",
        badgeBg: "#f3e8ff",
        badgeText: "#7e22ce",
        dot: "#c084fc",
      };
    case "admin":
      return {
        label: "Ban Chủ Nhiệm • Admin",
        badgeBg: "#dbeafe",
        badgeText: "#1d4ed8",
        dot: "#60a5fa",
      };
    case "lecturer":
      return {
        label: "Giảng viên • CVHT",
        badgeBg: "#e0e7ff",
        badgeText: "#4338ca",
        dot: "#818cf8",
      };
    default:
      return {
        label: "Sinh viên",
        badgeBg: "#d1fae5",
        badgeText: "#047857",
        dot: "#34d399",
      };
  }
};

function InfoRow({ icon, label, value, onPress }) {
  const content = (
    <View className="flex-row items-center py-3 border-b border-slate-100">
      <View className="w-9 h-9 rounded-xl bg-slate-100 items-center justify-center mr-3">
        <Ionicons name={icon} size={17} color="#475569" />
      </View>
      <View className="flex-1">
        <Text className="text-[11px] text-slate-400 font-semibold">{label}</Text>
        <Text
          className={`text-sm font-semibold mt-0.5 ${
            onPress ? "text-blue-600" : "text-slate-800"
          }`}
        >
          {value || "Chưa cập nhật"}
        </Text>
      </View>
      {onPress && <Ionicons name="open-outline" size={16} color="#94a3b8" />}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.7} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }
  return content;
}

const PROFILE_HEADER_MAX = 200;
const PROFILE_HEADER_MIN = 64;
const PROFILE_SCROLL_DISTANCE = 120;

const formatDateVN = (iso) => {
  if (!iso) return "Chưa cập nhật";
  const parts = String(iso).slice(0, 10).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
};

export default function ProfileScreen({ navigation }) {
  const { user, logout, updateUser } = useAuth();
  const { branding } = useBranding();
  const [studentProfile, setStudentProfile] = useState(null);
  const [lecturerProfile, setLecturerProfile] = useState(null);
  const [activePermissions, setActivePermissions] = useState([]);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [loading, setLoading] = useState(true);
  const scrollY = useRef(new Animated.Value(0)).current;

  const headerHeight = scrollY.interpolate({
    inputRange: [0, PROFILE_SCROLL_DISTANCE],
    outputRange: [PROFILE_HEADER_MAX, PROFILE_HEADER_MIN],
    extrapolate: "clamp",
  });

  const headerRadius = scrollY.interpolate({
    inputRange: [0, PROFILE_SCROLL_DISTANCE],
    outputRange: [24, 14],
    extrapolate: "clamp",
  });

  const expandedOpacity = scrollY.interpolate({
    inputRange: [0, PROFILE_SCROLL_DISTANCE * 0.55],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const expandedTranslateY = scrollY.interpolate({
    inputRange: [0, PROFILE_SCROLL_DISTANCE],
    outputRange: [0, -24],
    extrapolate: "clamp",
  });

  const collapsedOpacity = scrollY.interpolate({
    inputRange: [PROFILE_SCROLL_DISTANCE * 0.5, PROFILE_SCROLL_DISTANCE],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  // Modal Đổi mật khẩu
  const [pwdModalVisible, setPwdModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Modal Cập nhật liên hệ cá nhân (Email & SĐT)
  const [contactModalVisible, setContactModalVisible] = useState(false);
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const roleMeta = getRoleStyle(user?.role);
  const isStudent = user?.role === "student";
  const canManageRoles = hasPermission(user?.role, "system.manage_roles");
  const canUploadStudentAvatar =
    isStudent && Boolean(user?.studentId) && hasPermission(user?.role, "student.upload_avatar");

  const loadProfileData = async () => {
    try {
      const rbac = await fetchRolePermissions();
      const allowedList = rbac.definitions.filter((def) =>
        hasPermission(user?.role, def.key)
      );
      setActivePermissions(allowedList);

      if (user?.role === "student" && user?.studentId) {
        const stu = await fetchStudentById(user.studentId);
        setStudentProfile(stu);
        if (stu?.avatar && stu.avatar !== user.avatar) {
          updateUser({ avatar: stu.avatar });
        }
        setLecturerProfile(null);
      } else if (user?.lecturerId) {
        const allLecturers = await fetchLecturers();
        const found = allLecturers.find((l) => l.id === user.lecturerId) || null;
        setLecturerProfile(found);
        setStudentProfile(null);
      } else {
        setStudentProfile(null);
        setLecturerProfile(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", () => {
      loadProfileData();
    });
    loadProfileData();
    return unsubscribe;
  }, [navigation, user?.id, user?.role]);

  const handleConfirmLogout = () => {
    Alert.alert("Đăng xuất", "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản hiện tại?", [
      { text: "Hủy", style: "cancel" },
      { text: "Đăng xuất", style: "destructive", onPress: logout },
    ]);
  };

  const handleUploadMyAvatar = () => {
    if (!canUploadStudentAvatar || uploadingAvatar) return;
    promptPickStudentPhoto(async (asset) => {
      if (!asset?.base64) {
        Alert.alert("Lỗi ảnh", "Không đọc được dữ liệu ảnh. Vui lòng thử ảnh khác.");
        return;
      }
      setUploadingAvatar(true);
      try {
        const res = await uploadStudentAvatar(user.studentId, {
          imageBase64: asset.base64,
          mimeType: asset.mimeType || "image/jpeg",
        });
        if (!res.success) {
          Alert.alert("Không thể tải ảnh", res.message);
          return;
        }
        if (res.avatar) {
          updateUser({ avatar: res.avatar });
        }
        if (res.student) {
          setStudentProfile(res.student);
        } else {
          loadProfileData();
        }
        Alert.alert("Thành công", res.message || "Đã cập nhật ảnh đại diện sinh viên!");
      } finally {
        setUploadingAvatar(false);
      }
    });
  };

  const handleOpenContactModal = () => {
    const profile = studentProfile || lecturerProfile;
    setContactEmail(profile?.email || "");
    setContactPhone(profile?.phone || "");
    setContactModalVisible(true);
  };

  const handleSaveContact = async () => {
    // Sinh viên không được tự đổi email trường cấp -> chỉ gửi số điện thoại
    const payload = isStudent
      ? { phone: contactPhone }
      : { email: contactEmail, phone: contactPhone };
    const res = await updateOwnContactInfo(payload);
    if (!res.success) {
      Alert.alert("Thông báo", res.message);
      return;
    }
    setContactModalVisible(false);
    Alert.alert(
      "Thành công",
      isStudent ? "Đã cập nhật số điện thoại liên hệ!" : "Đã cập nhật thông tin liên hệ!"
    );
    loadProfileData();
  };

  const handleSavePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập đầy đủ các ô mật khẩu.");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Lỗi", "Mật khẩu xác nhận không khớp!");
      return;
    }
    const res = await changeUserPassword({
      userId: user?.id,
      currentPassword,
      newPassword,
    });
    if (!res.success) {
      Alert.alert("Đổi mật khẩu thất bại", res.message);
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPwdModalVisible(false);
    Alert.alert("Thành công", "Đã đổi mật khẩu tài khoản!");
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50 items-center justify-center" edges={["top"]}>
        <ActivityIndicator size="large" color="#2563eb" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-900" edges={["top"]}>
      <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
        {/* Sticky Collapsible Profile Header */}
        <Animated.View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 20,
            height: headerHeight,
            backgroundColor: "#0f172a",
            borderBottomLeftRadius: headerRadius,
            borderBottomRightRadius: headerRadius,
            overflow: "hidden",
            justifyContent: "center",
            paddingHorizontal: 20,
          }}
        >
          {/* Trạng thái mở rộng (căn giữa) */}
          <Animated.View
            style={{
              opacity: expandedOpacity,
              transform: [{ translateY: expandedTranslateY }],
              alignItems: "center",
            }}
          >
            <TouchableOpacity
              activeOpacity={canUploadStudentAvatar ? 0.8 : 1}
              disabled={!canUploadStudentAvatar || uploadingAvatar}
              onPress={handleUploadMyAvatar}
              style={{ position: "relative", marginBottom: 10 }}
            >
              {user?.avatar ? (
                <Image
                  source={{ uri: user.avatar }}
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: 38,
                    borderWidth: 2,
                    borderColor: "#60a5fa",
                    backgroundColor: "#334155",
                  }}
                />
              ) : (
                <View
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: 38,
                    borderWidth: 2,
                    borderColor: "#60a5fa",
                    backgroundColor: "#1e293b",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="person" size={34} color="#93c5fd" />
                </View>
              )}
              {canUploadStudentAvatar && (
                <View
                  style={{
                    position: "absolute",
                    right: -2,
                    bottom: -2,
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: "#2563eb",
                    borderWidth: 2,
                    borderColor: "#0f172a",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {uploadingAvatar ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Ionicons name="camera" size={13} color="#ffffff" />
                  )}
                </View>
              )}
            </TouchableOpacity>

            <Text
              style={{ fontSize: 19, fontWeight: "800", color: "#ffffff", textAlign: "center" }}
              numberOfLines={1}
            >
              {user?.name || "Người dùng"}
            </Text>
            <Text style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
              Tài khoản: @{user?.username}
            </Text>

            <View
              style={{
                backgroundColor: roleMeta.badgeBg,
                paddingHorizontal: 14,
                paddingVertical: 5,
                borderRadius: 9999,
                marginTop: 8,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: roleMeta.dot,
                  marginRight: 6,
                }}
              />
              <Text style={{ fontSize: 12, fontWeight: "700", color: roleMeta.badgeText }}>
                {roleMeta.label}
              </Text>
            </View>
          </Animated.View>

          {/* Trạng thái thu gọn 1 dòng khi cuộn xuống */}
          <Animated.View
            style={{
              position: "absolute",
              left: 20,
              right: 20,
              top: 0,
              bottom: 0,
              opacity: collapsedOpacity,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", flex: 1, paddingRight: 10 }}>
              {user?.avatar ? (
                <Image
                  source={{ uri: user.avatar }}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    borderWidth: 1.5,
                    borderColor: "#60a5fa",
                    marginRight: 10,
                    backgroundColor: "#334155",
                  }}
                />
              ) : (
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    borderWidth: 1.5,
                    borderColor: "#60a5fa",
                    marginRight: 10,
                    backgroundColor: "#1e293b",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="person" size={18} color="#93c5fd" />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "800", color: "#ffffff" }} numberOfLines={1}>
                  {user?.name || "Người dùng"}
                </Text>
                <Text style={{ fontSize: 11, color: "#94a3b8" }} numberOfLines={1}>
                  @{user?.username}
                </Text>
              </View>
            </View>

            <View
              style={{
                backgroundColor: roleMeta.badgeBg,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 9999,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "800", color: roleMeta.badgeText }}>
                {user?.role === "super_admin"
                  ? "IT"
                  : user?.role === "admin"
                  ? "Admin"
                  : user?.role === "lecturer"
                  ? "CVHT"
                  : "Sinh viên"}
              </Text>
            </View>
          </Animated.View>
        </Animated.View>

        <Animated.ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: PROFILE_HEADER_MAX + 12,
            paddingHorizontal: 16,
            paddingBottom: 36,
          }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: false }
          )}
        >
          {/* Thông tin chi tiết cho SINH VIÊN */}
          {studentProfile && (
            <View className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-4">
              <Text className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                Hồ sơ sinh viên
              </Text>
              <InfoRow icon="card-outline" label="Mã số sinh viên" value={studentProfile.studentCode} />
              <InfoRow icon="people-outline" label="Lớp sinh hoạt" value={studentProfile.className} />
              <InfoRow icon="school-outline" label="Chuyên ngành" value={studentProfile.major} />
              <InfoRow icon="calendar-outline" label="Khóa học" value={studentProfile.courseYear} />
              <InfoRow icon="male-female-outline" label="Giới tính" value={studentProfile.gender} />
              <InfoRow icon="gift-outline" label="Ngày sinh" value={formatDateVN(studentProfile.dob)} />
              <InfoRow icon="location-outline" label="Địa chỉ" value={studentProfile.address} />
              <InfoRow icon="person-circle-outline" label="Cố vấn học tập" value={studentProfile.advisorName} />
              <InfoRow
                icon="mail-outline"
                label="Email trường cấp (Cố định)"
                value={studentProfile.email}
                onPress={
                  studentProfile.email
                    ? () => Linking.openURL(`mailto:${studentProfile.email}`)
                    : null
                }
              />
              <InfoRow
                icon="call-outline"
                label="Số điện thoại"
                value={studentProfile.phone}
                onPress={
                  studentProfile.phone
                    ? () => Linking.openURL(`tel:${studentProfile.phone}`)
                    : null
                }
              />
            </View>
          )}

          {/* Thông tin chi tiết cho GIẢNG VIÊN / ADMIN */}
          {lecturerProfile && (
            <View className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-4">
              <Text className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                Hồ sơ cán bộ / giảng viên
              </Text>
              <InfoRow icon="card-outline" label="Mã giảng viên" value={lecturerProfile.lecturerCode} />
              <InfoRow icon="ribbon-outline" label="Học vị & Chức vụ" value={`${lecturerProfile.degree} • ${lecturerProfile.title}`} />
              <InfoRow
                icon="people-outline"
                label="Lớp đang cố vấn"
                value={
                  lecturerProfile.advisedClasses.length > 0
                    ? lecturerProfile.advisedClasses.join(", ")
                    : "Chưa phân công"
                }
              />
              <InfoRow
                icon="stats-chart-outline"
                label="Khối lượng hướng dẫn"
                value={`${lecturerProfile.teachingCount} tiết/tuần • ${lecturerProfile.thesisCount} KLTN • ${lecturerProfile.internshipCount} OJT • ${lecturerProfile.researchCount} NCKH`}
              />
              <InfoRow
                icon="mail-outline"
                label="Email công tác"
                value={lecturerProfile.email}
                onPress={
                  lecturerProfile.email
                    ? () => Linking.openURL(`mailto:${lecturerProfile.email}`)
                    : null
                }
              />
              <InfoRow
                icon="call-outline"
                label="Số điện thoại"
                value={lecturerProfile.phone}
                onPress={
                  lecturerProfile.phone
                    ? () => Linking.openURL(`tel:${lecturerProfile.phone}`)
                    : null
                }
              />
            </View>
          )}

          {/* Thông tin riêng cho SUPER ADMIN (IT) */}
          {user?.role === "super_admin" && (
            <View className="bg-white rounded-2xl p-4 border border-purple-100 shadow-sm mb-4">
              <Text className="text-xs font-extrabold text-purple-600 uppercase tracking-wider mb-1">
                Thông tin quản trị hệ thống (IT)
              </Text>
              <InfoRow icon="shield-checkmark-outline" label="Cấp độ truy cập" value="Super Admin (Toàn quyền hệ thống)" />
              <InfoRow icon="business-outline" label="Đơn vị" value="Phòng Công nghệ Thông tin • Khoa CNTT" />
              <InfoRow icon="checkmark-circle-outline" label="Trạng thái tài khoản" value="Đang hoạt động" />

              {canManageRoles && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate("HubTab", { screen: "RoleManagementScreen" })}
                  className="mt-3 bg-purple-600 py-3.5 px-4 rounded-xl flex-row items-center justify-center"
                >
                  <Ionicons name="options-outline" size={18} color="#ffffff" />
                  <Text className="text-white text-xs font-bold ml-2">
                    Mở Trung Tâm Quản Trị IT & Phân Quyền
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Quyền hạn hiện tại của tài khoản */}
          <View className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-4">
            <Text className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-2.5">
              Quyền hạn đang được cấp ({activePermissions.length})
            </Text>
            {activePermissions.length === 0 ? (
              <Text className="text-xs text-slate-500">
                Chỉ sử dụng các tiện ích tra cứu & học vụ trên cổng cá nhân sinh viên.
              </Text>
            ) : (
              <View className="flex-row flex-wrap">
                {activePermissions.map((perm) => (
                  <View
                    key={perm.key}
                    className="bg-slate-100 px-2.5 py-1.5 rounded-lg mr-1.5 mb-1.5 flex-row items-center"
                  >
                    <Ionicons name="checkmark-circle" size={13} color="#059669" />
                    <Text className="text-[11px] font-semibold text-slate-700 ml-1">
                      {perm.label}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Bảo mật & Cập nhật tài khoản */}
          <View className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-4">
            <Text className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-3">
              Tài khoản & Bảo mật
            </Text>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setPwdModalVisible(true)}
              className="flex-row items-center justify-between py-3 border-b border-slate-100"
            >
              <View className="flex-row items-center">
                <View className="w-9 h-9 rounded-xl bg-blue-50 items-center justify-center mr-3">
                  <Ionicons name="key-outline" size={18} color="#2563eb" />
                </View>
                <View>
                  <Text className="text-sm font-bold text-slate-800">Đổi mật khẩu</Text>
                  <Text className="text-[11px] text-slate-400">
                    Cập nhật mật khẩu đăng nhập tài khoản
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </TouchableOpacity>

            {canUploadStudentAvatar && (
              <TouchableOpacity
                activeOpacity={0.75}
                disabled={uploadingAvatar}
                onPress={handleUploadMyAvatar}
                className="flex-row items-center justify-between py-3 border-b border-slate-100"
              >
                <View className="flex-row items-center">
                  <View className="w-9 h-9 rounded-xl bg-indigo-50 items-center justify-center mr-3">
                    {uploadingAvatar ? (
                      <ActivityIndicator size="small" color="#4f46e5" />
                    ) : (
                      <Ionicons name="camera-outline" size={18} color="#4f46e5" />
                    )}
                  </View>
                  <View>
                    <Text className="text-sm font-bold text-slate-800">
                      Tải lên / Đổi ảnh sinh viên
                    </Text>
                    <Text className="text-[11px] text-slate-400">
                      Cập nhật ảnh đại diện & ảnh Thẻ sinh viên điện tử
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </TouchableOpacity>
            )}

            {(studentProfile || lecturerProfile) && (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={handleOpenContactModal}
                className="flex-row items-center justify-between pt-3"
              >
                <View className="flex-row items-center">
                  <View className="w-9 h-9 rounded-xl bg-emerald-50 items-center justify-center mr-3">
                    <Ionicons name="create-outline" size={18} color="#059669" />
                  </View>
                  <View>
                    <Text className="text-sm font-bold text-slate-800">
                      {isStudent
                        ? "Cập nhật số điện thoại"
                        : "Cập nhật Email & Số điện thoại"}
                    </Text>
                    <Text className="text-[11px] text-slate-400">
                      {isStudent
                        ? "Email do trường cấp cố định, chỉ đổi SĐT cá nhân"
                        : "Chỉnh sửa thông tin liên hệ cá nhân"}
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Thông tin ứng dụng (đồng bộ trực tiếp từ bảng app_info) */}
          <View className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-4">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">
                Thông tin ứng dụng
              </Text>
              <View className="bg-slate-100 px-2.5 py-0.5 rounded-full">
                <Text className="text-[10px] font-bold text-slate-600">
                  v{branding?.version || "1.0.0"}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center py-2 border-b border-slate-100">
              <AppLogo branding={branding} size={46} style={{ marginRight: 12 }} />
              <View className="flex-1">
                <Text className="text-sm font-extrabold text-slate-800" numberOfLines={2}>
                  {branding?.appName || "Hệ thống Quản lý Sinh viên Khoa CNTT"}
                </Text>
                <Text className="text-[11px] text-slate-500 mt-0.5" numberOfLines={1}>
                  {branding?.schoolName} • {branding?.facultyName}
                </Text>
              </View>
            </View>
            {Boolean(branding?.supportPhone) && (
              <InfoRow
                icon="call-outline"
                label="Hotline hỗ trợ"
                value={branding.supportPhone}
                onPress={() => Linking.openURL(`tel:${branding.supportPhone}`)}
              />
            )}
            {Boolean(branding?.supportEmail) && (
              <InfoRow
                icon="mail-outline"
                label="Email hỗ trợ IT"
                value={branding.supportEmail}
                onPress={() => Linking.openURL(`mailto:${branding.supportEmail}`)}
              />
            )}
            {Boolean(branding?.website) && (
              <InfoRow
                icon="globe-outline"
                label="Website"
                value={branding.website}
                onPress={() => Linking.openURL(branding.website)}
              />
            )}
            {Boolean(branding?.address) && (
              <InfoRow icon="business-outline" label="Địa chỉ" value={branding.address} />
            )}
            {Boolean(branding?.copyright) && (
              <Text className="text-[11px] text-slate-400 text-center mt-3 font-medium">
                {branding.copyright}
              </Text>
            )}
          </View>

          {/* Nút Đăng xuất cỡ lớn, rõ ràng */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleConfirmLogout}
            className="bg-rose-50 border border-rose-200 rounded-2xl py-4 px-5 flex-row items-center justify-center"
          >
            <Ionicons name="log-out-outline" size={20} color="#e11d48" />
            <Text className="text-rose-600 font-bold text-sm ml-2">
              Đăng xuất tài khoản
            </Text>
          </TouchableOpacity>
        </Animated.ScrollView>
      </View>

      {/* Modal Đổi mật khẩu */}
      <Modal
        visible={pwdModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPwdModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 14 }}>
              Đổi Mật Khẩu Tài Khoản
            </Text>

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Mật khẩu hiện tại
            </Text>
            <TextInput
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              placeholder="Nhập mật khẩu hiện tại..."
              style={{
                borderWidth: 1,
                borderColor: "#cbd5e1",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                marginBottom: 12,
              }}
            />

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Mật khẩu mới
            </Text>
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              placeholder="Ít nhất 3 ký tự..."
              style={{
                borderWidth: 1,
                borderColor: "#cbd5e1",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                marginBottom: 12,
              }}
            />

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Xác nhận mật khẩu mới
            </Text>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              placeholder="Nhập lại mật khẩu mới..."
              style={{
                borderWidth: 1,
                borderColor: "#cbd5e1",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                marginBottom: 16,
              }}
            />

            <View style={{ flexDirection: "row" }}>
              <TouchableOpacity
                onPress={() => setPwdModalVisible(false)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: "#f1f5f9",
                  alignItems: "center",
                  marginRight: 8,
                }}
              >
                <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSavePassword}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: "#2563eb",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>Lưu mật khẩu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Cập nhật Email & Số điện thoại */}
      <Modal
        visible={contactModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setContactModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 14 }}>
              {isStudent ? "Cập Nhật Số Điện Thoại" : "Cập Nhật Thông Tin Liên Hệ"}
            </Text>

            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569" }}>
                {isStudent ? "Email trường cấp (Mặc định)" : "Email"}
              </Text>
              {isStudent && (
                <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#f1f5f9", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999 }}>
                  <Ionicons name="lock-closed" size={10} color="#64748b" />
                  <Text style={{ fontSize: 10, fontWeight: "700", color: "#64748b", marginLeft: 3 }}>
                    Không thể đổi
                  </Text>
                </View>
              )}
            </View>
            <TextInput
              value={contactEmail}
              onChangeText={setContactEmail}
              editable={!isStudent}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="VD: ten@university.edu.vn"
              style={{
                borderWidth: 1,
                borderColor: isStudent ? "#e2e8f0" : "#cbd5e1",
                backgroundColor: isStudent ? "#f8fafc" : "#ffffff",
                color: isStudent ? "#64748b" : "#0f172a",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                marginBottom: isStudent ? 6 : 12,
              }}
            />
            {isStudent && (
              <Text style={{ fontSize: 11, color: "#64748b", marginBottom: 12 }}>
                Email này do nhà trường cấp cố định để dùng cho các phần mềm trong hệ sinh thái.
              </Text>
            )}

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Số điện thoại
            </Text>
            <TextInput
              value={contactPhone}
              onChangeText={setContactPhone}
              keyboardType="phone-pad"
              placeholder="VD: 0901234567"
              style={{
                borderWidth: 1,
                borderColor: "#cbd5e1",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                marginBottom: 16,
              }}
            />

            <View style={{ flexDirection: "row" }}>
              <TouchableOpacity
                onPress={() => setContactModalVisible(false)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: "#f1f5f9",
                  alignItems: "center",
                  marginRight: 8,
                }}
              >
                <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveContact}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: "#059669",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>Lưu liên hệ</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
