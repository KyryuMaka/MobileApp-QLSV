import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { hasPermission } from "../services/api";

export default function FacultyHubScreen({ navigation }) {
  const { user } = useAuth();
  const canManageRoles = hasPermission(user?.role, "system.manage_roles");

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
    <ScrollView className="flex-1 bg-slate-50 p-4">
      {/* Banner Giới thiệu Khoa */}
      <View className="bg-blue-700 p-5 rounded-2xl mb-5 shadow-sm">
        <View className="flex-row items-center mb-1">
          <Ionicons name="apps" size={20} color="#93c5fd" />
          <Text className="text-white text-base font-bold ml-2">
            Ban Chủ Nhiệm & Giáo Vụ Khoa
          </Text>
        </View>
        <Text className="text-blue-100 text-xs">
          Trung tâm điều phối học vụ, rèn luyện, doanh nghiệp & tốt nghiệp tích hợp.
        </Text>
      </View>

      <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
        Danh mục phân hệ quản lý
      </Text>

      {/* Grid danh sách các module */}
      <View className="flex-row flex-wrap justify-between pb-10">
        {MENU_ITEMS.map((item, index) => (
          <TouchableOpacity
            key={index}
            activeOpacity={0.7}
            onPress={() => navigation.navigate(item.screen)}
            className="w-[48%] bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm justify-between"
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
    </ScrollView>
  );
}
