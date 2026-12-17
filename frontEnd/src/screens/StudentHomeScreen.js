import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { fetchStudentById } from "../services/api";

export default function StudentHomeScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async () => {
    try {
      const data = await fetchStudentById(user?.studentId || user?.studentCode || "stu1");
      setStudent(data);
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

  const handleConfirmLogout = () => {
    Alert.alert("Đăng xuất", "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản sinh viên?", [
      { text: "Hủy", style: "cancel" },
      { text: "Đăng xuất", style: "destructive", onPress: logout },
    ]);
  };

  if (loading || !student) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50 items-center justify-center" edges={["top"]}>
        <ActivityIndicator size="large" color="#2563eb" />
      </SafeAreaView>
    );
  }

  const tuition = student.currentTuition;

  return (
    <SafeAreaView className="flex-1 bg-slate-900" edges={["top"]}>
      <ScrollView
        className="flex-1 bg-slate-50"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Sinh viên */}
        <View className="bg-slate-900 px-5 pt-4 pb-7 rounded-b-3xl">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center bg-slate-800 px-3 py-1.5 rounded-full">
              <View className="w-2 h-2 rounded-full bg-emerald-400 mr-2" />
              <Text className="text-xs font-semibold text-slate-200">
                Cổng thông tin Sinh viên
              </Text>
            </View>
            <View className="bg-blue-500/20 border border-blue-400/30 px-2.5 py-1 rounded-full">
              <Text className="text-[11px] font-bold text-blue-200">
                {student.className}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center">
            <Image
              source={{ uri: student.avatar }}
              className="w-16 h-16 rounded-full border-2 border-blue-400 mr-4 bg-slate-700"
            />
            <View className="flex-1">
              <Text className="text-xl font-extrabold text-white">{student.fullName}</Text>
              <Text className="text-xs text-blue-200 font-semibold mt-1">
                MSSV: {student.studentCode} • {student.courseYear}
              </Text>
              <Text className="text-xs text-slate-300 mt-0.5" numberOfLines={1}>
                {student.major}
              </Text>
              <Text className="text-[11px] text-slate-400 mt-0.5" numberOfLines={1}>
                CVHT: {student.advisorName}
              </Text>
            </View>
          </View>
        </View>

        <View className="p-4">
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

          {/* Tình trạng học phí */}
          <View className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm mt-3 flex-row items-center justify-between">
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
          </View>

          {/* Danh mục tiện ích cá nhân */}
          <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-5 mb-2 ml-1">
            Tiện ích học vụ
          </Text>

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

          {/* Nút Đăng xuất lớn, rõ ràng, dễ bấm bằng 1 tay */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleConfirmLogout}
            className="mt-6 bg-rose-50 border border-rose-200 rounded-2xl py-4 px-5 flex-row items-center justify-center"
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
