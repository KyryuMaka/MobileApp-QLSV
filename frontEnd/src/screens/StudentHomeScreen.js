import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Animated,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import {
  fetchStudentById,
  fetchUnreadNotificationCount,
  fetchWarnings,
  hasPermission,
} from "../services/api";

const STUDENT_HEADER_MAX = 112;
const STUDENT_HEADER_MIN = 60;
const STUDENT_SCROLL_DISTANCE = 80;

export default function StudentHomeScreen({ navigation }) {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [warningCount, setWarningCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const scrollY = useRef(new Animated.Value(0)).current;

  const headerHeight = scrollY.interpolate({
    inputRange: [0, STUDENT_SCROLL_DISTANCE],
    outputRange: [STUDENT_HEADER_MAX, STUDENT_HEADER_MIN],
    extrapolate: "clamp",
  });

  const headerRadius = scrollY.interpolate({
    inputRange: [0, STUDENT_SCROLL_DISTANCE],
    outputRange: [24, 14],
    extrapolate: "clamp",
  });

  const expandedOpacity = scrollY.interpolate({
    inputRange: [0, STUDENT_SCROLL_DISTANCE * 0.55],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const expandedTranslateY = scrollY.interpolate({
    inputRange: [0, STUDENT_SCROLL_DISTANCE],
    outputRange: [0, -14],
    extrapolate: "clamp",
  });

  const collapsedOpacity = scrollY.interpolate({
    inputRange: [STUDENT_SCROLL_DISTANCE * 0.45, STUDENT_SCROLL_DISTANCE],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const loadProfile = async () => {
    try {
      const targetStuId = user?.studentId || user?.studentCode || "stu1";
      const [data, unread, warns] = await Promise.all([
        fetchStudentById(targetStuId),
        fetchUnreadNotificationCount(user?.id),
        fetchWarnings({ studentId: user?.studentId || "stu1" }),
      ]);
      setStudent(data);
      setUnreadCount(unread);
      setWarningCount(warns.length);
    } catch (err) {
      console.error("Lỗi tải hồ sơ sinh viên:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadProfile();
    });
    return unsubscribe;
  }, [navigation, user?.studentId]);

  if (loading || !student) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50 items-center justify-center" edges={["top"]}>
        <ActivityIndicator size="large" color="#2563eb" />
      </SafeAreaView>
    );
  }

  const tuition = student.currentTuition;
  const canViewLecturers = hasPermission(user?.role, "lecturer.view");

  return (
    <SafeAreaView className="flex-1 bg-slate-900" edges={["top"]}>
      <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
        {/* Sticky Collapsible Header Sinh viên */}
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
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#34d399", marginRight: 6 }} />
                <Text style={{ fontSize: 12, fontWeight: "600", color: "#6ee7b7" }}>
                  Cổng thông tin Sinh viên
                </Text>
              </View>
              <Text style={{ fontSize: 20, fontWeight: "800", color: "#ffffff" }} numberOfLines={1}>
                Xin chào, {student.fullName}
              </Text>
              <Text style={{ fontSize: 12, fontWeight: "600", color: "#bfdbfe", marginTop: 2 }}>
                {student.studentCode} • Lớp {student.className}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigation.navigate("ProfileTab")}
              style={{ alignItems: "center" }}
            >
              <Image
                source={{ uri: student.avatar }}
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  borderWidth: 2,
                  borderColor: "#60a5fa",
                  backgroundColor: "#334155",
                }}
              />
              <Text style={{ fontSize: 10, fontWeight: "600", color: "#cbd5e1", marginTop: 3 }}>
                Thông tin
              </Text>
            </TouchableOpacity>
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
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ fontSize: 15, fontWeight: "800", color: "#ffffff" }} numberOfLines={1}>
                {student.fullName}
              </Text>
              <Text style={{ fontSize: 11, color: "#93c5fd" }} numberOfLines={1}>
                {student.studentCode} • Lớp {student.className}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigation.navigate("ProfileTab")}
            >
              <Image
                source={{ uri: student.avatar }}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  borderWidth: 1.5,
                  borderColor: "#60a5fa",
                  backgroundColor: "#334155",
                }}
              />
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>

        <Animated.ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: STUDENT_HEADER_MAX + 12,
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
          {/* NÚT MỞ THẺ SINH VIÊN NHANH */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate("StudentIdCard")}
            className="bg-blue-600 p-4 rounded-2xl flex-row items-center justify-between shadow-md shadow-blue-500/20"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-12 h-12 bg-white/20 rounded-xl items-center justify-center mr-3">
                <Ionicons name="barcode-outline" size={26} color="#ffffff" />
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">Thẻ Sinh Viên Điện Tử</Text>
                <Text className="text-blue-100 text-xs mt-0.5">
                  Mở mã vạch để điểm danh & vào thư viện
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#ffffff" />
          </TouchableOpacity>

          {/* Thống kê học vụ cá nhân */}
          <View className="flex-row mt-3">
            <View className="flex-1 bg-white p-4 rounded-2xl border border-slate-100 mr-2 shadow-sm">
              <Text className="text-[11px] text-slate-400 font-semibold uppercase">
                GPA Tích lũy
              </Text>
              <Text className="text-2xl font-black text-blue-600 mt-1">
                {student.gpa10.toFixed(2)}
              </Text>
              <Text className="text-[11px] text-slate-500 mt-0.5">
                Hệ 4: {student.gpa4.toFixed(2)} ({student.totalCredits} TC)
              </Text>
            </View>

            <View className="flex-1 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <Text className="text-[11px] text-slate-400 font-semibold uppercase">
                Điểm Rèn Luyện
              </Text>
              <Text className="text-2xl font-black text-emerald-600 mt-1">
                {student.drlPoints} đ
              </Text>
              <Text className="text-[11px] text-slate-500 mt-0.5">
                {student.drlPoints >= 90 ? "Xuất sắc" : student.drlPoints >= 80 ? "Tốt" : "Khá"}
              </Text>
            </View>
          </View>

          {/* Tình trạng học phí (bấm để xem chi tiết học phí & học bổng) */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate("FinanceScreen")}
            className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm mt-3 flex-row items-center justify-between"
          >
            <View className="flex-1 pr-2">
              <Text className="text-[11px] text-slate-400 font-semibold uppercase">
                Học phí học kỳ hiện tại
              </Text>
              <Text
                className={`text-sm font-bold mt-1 ${
                  tuition?.tuitionStatus === "paid" ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {tuition?.tuitionStatus === "paid"
                  ? "Đã hoàn thành học phí"
                  : `Còn nợ ${tuition?.tuitionDebt?.toLocaleString("vi-VN")} đ`}
              </Text>
              <Text className="text-[11px] text-blue-600 font-semibold mt-1">
                Chạm để xem chi tiết các kỳ & học bổng →
              </Text>
            </View>
            <View
              className={`px-3 py-1.5 rounded-full ${
                tuition?.tuitionStatus === "paid" ? "bg-emerald-50" : "bg-rose-50"
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  tuition?.tuitionStatus === "paid" ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {tuition?.tuitionStatus === "paid" ? "Đủ điều kiện thi" : "Cần đóng phí"}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Danh mục tiện ích cá nhân */}
          <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-5 mb-2 ml-1">
            Tiện ích học vụ
          </Text>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate("NotificationsScreen")}
            className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mb-3"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 bg-blue-50 rounded-xl items-center justify-center mr-3">
                <Ionicons name="notifications-outline" size={22} color="#2563eb" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-slate-800">Hộp Thư Thông Báo</Text>
                <Text className="text-xs text-slate-400 mt-0.5">
                  Tin báo từ Khoa, lịch thi, duyệt đơn & nhắc nhở học vụ
                </Text>
              </View>
            </View>
            <View className="flex-row items-center">
              {unreadCount > 0 && (
                <View className="bg-rose-500 px-2 py-0.5 rounded-full mr-2">
                  <Text className="text-[10px] font-bold text-white">{unreadCount}</Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate("ExamScheduleScreen")}
            className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mb-3"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 bg-rose-50 rounded-xl items-center justify-center mr-3">
                <Ionicons name="calendar-outline" size={22} color="#e11d48" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-slate-800">Lịch Thi Học Kỳ</Text>
                <Text className="text-xs text-slate-400 mt-0.5">
                  Xem ngày thi, giờ thi, phòng thi giữa kỳ & cuối kỳ
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate("AttendanceScreen")}
            className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mb-3"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 bg-teal-50 rounded-xl items-center justify-center mr-3">
                <Ionicons name="checkbox-outline" size={22} color="#0d9488" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-slate-800">Chuyên Cần & Điểm Danh</Text>
                <Text className="text-xs text-slate-400 mt-0.5">
                  Theo dõi số buổi có mặt, đi trễ, vắng từng môn
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate("StudentDetail", { studentId: student.id, student })}
            className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 bg-indigo-50 rounded-xl items-center justify-center mr-3">
                <Ionicons name="newspaper-outline" size={22} color="#4f46e5" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-slate-800">Bảng Điểm & Chuẩn Đầu Ra</Text>
                <Text className="text-xs text-slate-400 mt-0.5">
                  Tra cứu điểm các học phần, chứng chỉ tốt nghiệp
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate("StudentRequests")}
            className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mt-3"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 bg-emerald-50 rounded-xl items-center justify-center mr-3">
                <Ionicons name="document-text-outline" size={22} color="#059669" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-slate-800">Gửi Đơn Từ Học Vụ</Text>
                <Text className="text-xs text-slate-400 mt-0.5">
                  Xin hoãn thi, giấy xác nhận SV, cấp lại thẻ & theo dõi duyệt
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </TouchableOpacity>

          <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-5 mb-2 ml-1">
            Tài chính, Tốt nghiệp & Nghiên cứu
          </Text>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate("FinanceScreen")}
            className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mb-3"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 bg-amber-50 rounded-xl items-center justify-center mr-3">
                <Ionicons name="cash-outline" size={22} color="#d97706" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-slate-800">Học Phí & Học Bổng</Text>
                <Text className="text-xs text-slate-400 mt-0.5">
                  Xem lịch sử đóng học phí các kỳ & danh hiệu học bổng
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate("ThesesScreen")}
            className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mb-3"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 bg-blue-50 rounded-xl items-center justify-center mr-3">
                <Ionicons name="school-outline" size={22} color="#2563eb" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-slate-800">Khóa Luận Tốt Nghiệp</Text>
                <Text className="text-xs text-slate-400 mt-0.5">
                  Theo dõi đề tài, GVHD, lịch bảo vệ & điểm hội đồng
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate("InternshipScreen")}
            className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mb-3"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 bg-indigo-50 rounded-xl items-center justify-center mr-3">
                <Ionicons name="business-outline" size={22} color="#4f46e5" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-slate-800">Thực Tập Doanh Nghiệp (OJT)</Text>
                <Text className="text-xs text-slate-400 mt-0.5">
                  Xem nơi thực tập, mentor doanh nghiệp & điểm đánh giá
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate("ResearchScreen")}
            className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mb-3"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 bg-cyan-50 rounded-xl items-center justify-center mr-3">
                <Ionicons name="bulb-outline" size={22} color="#0891b2" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-slate-800">Nghiên Cứu Khoa Học (NCKH)</Text>
                <Text className="text-xs text-slate-400 mt-0.5">
                  Trạng thái duyệt đề tài NCKH & kết quả giải thưởng
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate("WarningScreen")}
            className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mb-3"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 bg-rose-50 rounded-xl items-center justify-center mr-3">
                <Ionicons name="alert-circle-outline" size={22} color="#e11d48" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-slate-800">Cảnh Báo Học Vụ</Text>
                <Text className="text-xs text-slate-400 mt-0.5">
                  Kiểm tra tình trạng cảnh báo GPA & nợ tín chỉ
                </Text>
              </View>
            </View>
            <View className="flex-row items-center">
              {warningCount > 0 && (
                <View className="bg-rose-500 px-2 py-0.5 rounded-full mr-2">
                  <Text className="text-[10px] font-bold text-white">{warningCount}</Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </View>
          </TouchableOpacity>

          {canViewLecturers && (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigation.navigate("LecturerListScreen")}
              className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mt-3"
            >
              <View className="flex-row items-center flex-1">
                <View className="w-11 h-11 bg-violet-50 rounded-xl items-center justify-center mr-3">
                  <Ionicons name="briefcase-outline" size={22} color="#7c3aed" />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-bold text-slate-800">Danh Sách Giảng Viên Khoa</Text>
                  <Text className="text-xs text-slate-400 mt-0.5">
                    Tra cứu thông tin liên hệ giảng viên & cố vấn học tập
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </Animated.ScrollView>
      </View>
    </SafeAreaView>
  );
}
