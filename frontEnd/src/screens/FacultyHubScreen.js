import React from "react";
import { View, Text, TouchableOpacity, ScrollView, Image, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { hasPermission } from "../services/api";

const getRoleLabel = (role) => {
  if (role === "super_admin") return "Quản trị Hệ thống • IT";
  if (role === "admin") return "Ban Chủ Nhiệm • Giáo vụ Khoa";
  return "Giảng viên • Cố vấn học tập";
};

export default function FacultyHubScreen({ navigation }) {
  const { user, logout } = useAuth();
  const canManageRoles = hasPermission(user?.role, "system.manage_roles");
  const canViewLecturers = hasPermission(user?.role, "lecturer.view");

  const handleConfirmLogout = () => {
    Alert.alert("Đăng xuất", "Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?", [
      { text: "Hủy", style: "cancel" },
      { text: "Đăng xuất", style: "destructive", onPress: logout },
    ]);
  };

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
      desc: "Thời khóa biểu tuần các lớp",
      icon: "time",
      color: "bg-teal-500",
      screen: "ScheduleScreen",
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
      <ScrollView
        className="flex-1 bg-slate-50"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header đồng nhất với Trang cá nhân Sinh viên & Danh sách SV */}
        <View className="bg-slate-900 px-5 pt-3 pb-6 rounded-b-3xl">
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-row items-center bg-slate-800 px-3 py-1.5 rounded-full">
              <Ionicons name="apps" size={14} color="#93c5fd" />
              <Text className="text-xs font-semibold text-slate-200 ml-1.5">
                {getRoleLabel(user?.role)}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center">
            {user?.avatar ? (
              <Image
                source={{ uri: user.avatar }}
                className="w-14 h-14 rounded-full border-2 border-blue-400 mr-3.5 bg-slate-700"
              />
            ) : (
              <View className="w-14 h-14 rounded-full border-2 border-blue-400 mr-3.5 bg-slate-800 items-center justify-center">
                <Ionicons name="person" size={26} color="#93c5fd" />
              </View>
            )}
            <View className="flex-1">
              <Text className="text-lg font-extrabold text-white" numberOfLines={1}>
                {user?.name || "Nghiệp vụ Khoa"}
              </Text>
              <Text className="text-xs text-slate-300 mt-0.5">
                Trung tâm điều phối học vụ, rèn luyện, doanh nghiệp & tốt nghiệp
              </Text>
            </View>
          </View>
        </View>

        <View className="p-4">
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

          {/* Nút Đăng xuất lớn, đồng nhất với Trang cá nhân Sinh viên */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleConfirmLogout}
            className="mt-3 bg-rose-50 border border-rose-200 rounded-2xl py-4 px-5 flex-row items-center justify-center"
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
