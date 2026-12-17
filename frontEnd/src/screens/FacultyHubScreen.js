import React, { useState, useEffect, useRef } from "react";
import { View, Text, TouchableOpacity, Image, Animated } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { hasPermission, fetchUnreadNotificationCount } from "../services/api";

const getRoleLabel = (role) => {
  if (role === "super_admin") return "Quản trị Hệ thống • IT";
  if (role === "admin") return "Ban Chủ Nhiệm • Giáo vụ Khoa";
  return "Giảng viên • Cố vấn học tập";
};

const HEADER_MAX_HEIGHT = 112;
const HEADER_MIN_HEIGHT = 60;
const SCROLL_DISTANCE = 80;

export default function FacultyHubScreen({ navigation }) {
  const { user } = useAuth();
  const [, setFocusTick] = useState(0);
  const canManageRoles = hasPermission(user?.role, "system.manage_roles");
  const canManageMasterData = hasPermission(user?.role, "student.create");
  const canViewLecturers = hasPermission(user?.role, "lecturer.view");
  const canManageAttendance = hasPermission(user?.role, "attendance.manage");
  const [unreadCount, setUnreadCount] = useState(0);
  const scrollY = useRef(new Animated.Value(0)).current;

  const headerHeight = scrollY.interpolate({
    inputRange: [0, SCROLL_DISTANCE],
    outputRange: [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
    extrapolate: "clamp",
  });

  const headerRadius = scrollY.interpolate({
    inputRange: [0, SCROLL_DISTANCE],
    outputRange: [24, 14],
    extrapolate: "clamp",
  });

  const expandedOpacity = scrollY.interpolate({
    inputRange: [0, SCROLL_DISTANCE * 0.55],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const expandedTranslateY = scrollY.interpolate({
    inputRange: [0, SCROLL_DISTANCE],
    outputRange: [0, -14],
    extrapolate: "clamp",
  });

  const collapsedOpacity = scrollY.interpolate({
    inputRange: [SCROLL_DISTANCE * 0.45, SCROLL_DISTANCE],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  useEffect(() => {
    const loadUnread = () => {
      setFocusTick((t) => t + 1); // Bắt buộc re-render để cập nhật ngay khi IT bật/tắt quyền RBAC
      fetchUnreadNotificationCount(user?.id).then(setUnreadCount);
    };
    const unsubscribe = navigation?.addListener?.("focus", loadUnread);
    loadUnread();
    return unsubscribe;
  }, [navigation, user?.id]);

  const MENU_ITEMS = [
    ...(canManageRoles
      ? [
          {
            title: "Quản Trị IT & Quyền",
            desc: "Cấp vai trò, khóa tài khoản & nhật ký hệ thống",
            icon: "shield-checkmark",
            color: "bg-purple-700",
            screen: "RoleManagementScreen",
          },
        ]
      : []),
    ...(canManageMasterData
      ? [
          {
            title: "Danh Mục Đào Tạo",
            desc: "Quản lý học kỳ, chuyên ngành & môn học",
            icon: "library",
            color: "bg-slate-700",
            screen: "MasterDataScreen",
          },
        ]
      : []),
    {
      title: "Lớp Sinh Hoạt & CVHT",
      desc: "Danh sách lớp, ngành học & cố vấn học tập",
      icon: "people-circle",
      color: "bg-sky-600",
      screen: "ClassManagementScreen",
    },
    ...(canViewLecturers
      ? [
          {
            title: "Danh Sách Giảng Viên",
            desc: "Đội ngũ giảng viên, CVHT & khối lượng hướng dẫn",
            icon: "briefcase",
            color: "bg-violet-600",
            screen: "LecturerListScreen",
          },
        ]
      : []),
    {
      title: "Báo Cáo & Phân Tích",
      desc: "Phân tích GPA, ĐRL, học phí & việc làm",
      icon: "stats-chart",
      color: "bg-blue-600",
      screen: "AnalyticsDashboardScreen",
    },
    {
      title: "Lịch Học & Lịch Dạy",
      desc: "Thời khóa biểu theo tuần, tháng, năm",
      icon: "time",
      color: "bg-teal-500",
      screen: "ScheduleScreen",
    },
    ...(canManageAttendance
      ? [
          {
            title: "Điểm Danh Buổi Học",
            desc: "Chấm chuyên cần sinh viên theo buổi",
            icon: "checkbox",
            color: "bg-teal-700",
            screen: "AttendanceScreen",
          },
        ]
      : []),
    {
      title: "Lịch Thi Học Kỳ",
      desc: "Lịch thi giữa kỳ, cuối kỳ & phòng thi",
      icon: "calendar",
      color: "bg-pink-600",
      screen: "ExamScheduleScreen",
    },
    {
      title: unreadCount > 0 ? `Thông Báo (${unreadCount})` : "Hộp Thư Thông Báo",
      desc: "Gửi thông báo toàn Khoa & xem tin mới",
      icon: "notifications",
      color: "bg-orange-500",
      screen: "NotificationsScreen",
    },
    {
      title: "Khóa Luận Tốt Nghiệp",
      desc: "Hội đồng, GVHD & bảo vệ KLTN",
      icon: "school",
      color: "bg-blue-500",
      screen: "ThesesScreen",
    },
    {
      title: "Thực Tập Doanh Nghiệp",
      desc: "Tiến độ OJT & đánh giá công ty",
      icon: "business",
      color: "bg-indigo-500",
      screen: "InternshipScreen",
    },
    {
      title: "Duyệt Đơn Từ Học Vụ",
      desc: "Hoãn thi, bảo lưu, xác nhận SV",
      icon: "document-text",
      color: "bg-emerald-500",
      screen: "RequestsScreen",
    },
    {
      title: "Cảnh Báo & Buộc Thôi Học",
      desc: "Rà soát nợ tín chỉ & GPA thấp",
      icon: "alert-circle",
      color: "bg-rose-500",
      screen: "WarningScreen",
    },
    {
      title: "Học Phí & Học Bổng",
      desc: "Theo dõi nợ phí & xét học bổng",
      icon: "cash",
      color: "bg-amber-500",
      screen: "FinanceScreen",
    },
    {
      title: "Nghiên Cứu Khoa Học",
      desc: "Đề tài sinh viên NCKH & giải thưởng",
      icon: "bulb",
      color: "bg-cyan-500",
      screen: "ResearchScreen",
    },
    {
      title: "Sự Kiện & Điểm Rèn Luyện",
      desc: "Hội thảo, quét QR cộng ĐRL",
      icon: "qr-code",
      color: "bg-purple-500",
      screen: "EventsScreen",
    },
  ];

  return (
    <SafeAreaView className="flex-1 bg-slate-900" edges={["top"]}>
      <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
        {/* Sticky Collapsible Header */}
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
            paddingHorizontal: 20,
            justifyContent: "center",
          }}
        >
          {/* Trạng thái mở rộng */}
          <Animated.View
            style={{
              opacity: expandedOpacity,
              transform: [{ translateY: expandedTranslateY }],
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                <Ionicons name="apps" size={14} color="#93c5fd" />
                <Text style={{ fontSize: 12, fontWeight: "600", color: "#bfdbfe", marginLeft: 6 }}>
                  {getRoleLabel(user?.role)}
                </Text>
              </View>
              <Text style={{ fontSize: 20, fontWeight: "800", color: "#ffffff" }} numberOfLines={1}>
                Nghiệp Vụ & Tiện Ích Khoa
              </Text>
              <Text style={{ fontSize: 12, color: "#cbd5e1", marginTop: 2 }} numberOfLines={1}>
                Điều phối học vụ, rèn luyện, doanh nghiệp & tốt nghiệp
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigation.navigate("ProfileTab")}
              style={{ alignItems: "center" }}
            >
              {user?.avatar ? (
                <Image
                  source={{ uri: user.avatar }}
                  style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: "#60a5fa", backgroundColor: "#334155" }}
                />
              ) : (
                <View style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: "#60a5fa", backgroundColor: "#1e293b", alignItems: "center", justifyContent: "center" }}>
                  <Ionicons name="person" size={22} color="#93c5fd" />
                </View>
              )}
              <Text style={{ fontSize: 10, fontWeight: "600", color: "#cbd5e1", marginTop: 3 }}>
                Thông tin
              </Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Trạng thái thu gọn khi cuộn xuống */}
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
              <Ionicons name="apps" size={18} color="#93c5fd" />
              <Text
                style={{ fontSize: 16, fontWeight: "800", color: "#ffffff", marginLeft: 8 }}
                numberOfLines={1}
              >
                Nghiệp Vụ Khoa
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigation.navigate("ProfileTab")}
            >
              {user?.avatar ? (
                <Image
                  source={{ uri: user.avatar }}
                  style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: "#60a5fa", backgroundColor: "#334155" }}
                />
              ) : (
                <View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: "#60a5fa", backgroundColor: "#1e293b", alignItems: "center", justifyContent: "center" }}>
                  <Ionicons name="person" size={16} color="#93c5fd" />
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>

        <Animated.ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: HEADER_MAX_HEIGHT + 12,
            paddingHorizontal: 16,
            paddingBottom: 32,
          }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: false }
          )}
        >
          <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 ml-1">
            Danh mục phân hệ quản lý
          </Text>

          {/* Grid danh sách các module */}
          <View className="flex-row flex-wrap justify-between">
            {MENU_ITEMS.map((item, index) => (
              <TouchableOpacity
                key={index}
                activeOpacity={0.75}
                onPress={() => navigation.navigate(item.screen)}
                className="w-[48.5%] bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm justify-between"
              >
                <View>
                  <View
                    className={`w-11 h-11 ${item.color} rounded-2xl items-center justify-center mb-3`}
                  >
                    <Ionicons name={item.icon} size={22} color="#ffffff" />
                  </View>
                  <Text className="text-sm font-bold text-slate-800 leading-snug">
                    {item.title}
                  </Text>
                  <Text className="text-[11px] text-slate-400 mt-1 leading-4">
                    {item.desc}
                  </Text>
                </View>

                <View className="flex-row justify-end mt-3">
                  <Ionicons name="arrow-forward-circle" size={20} color="#cbd5e1" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.ScrollView>
      </View>
    </SafeAreaView>
  );
}
