import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Linking,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import {
  fetchStudentById,
  fetchLecturers,
  fetchRolePermissions,
  hasPermission,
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

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [studentProfile, setStudentProfile] = useState(null);
  const [lecturerProfile, setLecturerProfile] = useState(null);
  const [activePermissions, setActivePermissions] = useState([]);
  const [loading, setLoading] = useState(true);

  const roleMeta = getRoleStyle(user?.role);
  const canManageRoles = hasPermission(user?.role, "system.manage_roles");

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

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50 items-center justify-center" edges={["top"]}>
        <ActivityIndicator size="large" color="#2563eb" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-900" edges={["top"]}>
      <ScrollView
        className="flex-1 bg-slate-50"
        contentContainerStyle={{ paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Hồ sơ người đang đăng nhập */}
        <View className="bg-slate-900 px-5 pt-5 pb-7 rounded-b-3xl items-center">
          {user?.avatar ? (
            <Image
              source={{ uri: user.avatar }}
              className="w-20 h-20 rounded-full border-2 border-blue-400 bg-slate-700 mb-3"
            />
          ) : (
            <View className="w-20 h-20 rounded-full border-2 border-blue-400 bg-slate-800 items-center justify-center mb-3">
              <Ionicons name="person" size={36} color="#93c5fd" />
            </View>
          )}

          <Text className="text-xl font-extrabold text-white text-center">
            {user?.name || "Người dùng"}
          </Text>
          <Text className="text-xs text-slate-400 mt-1">
            Tài khoản: @{user?.username}
          </Text>

          <View
            style={{
              backgroundColor: roleMeta.badgeBg,
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 9999,
              marginTop: 10,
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
        </View>

        <View className="p-4">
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
              <InfoRow icon="gift-outline" label="Ngày sinh" value={studentProfile.dob} />
              <InfoRow icon="person-circle-outline" label="Cố vấn học tập" value={studentProfile.advisorName} />
              <InfoRow
                icon="mail-outline"
                label="Email"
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
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
