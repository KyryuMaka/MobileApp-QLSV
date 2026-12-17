import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, Image, ActivityIndicator } from "react-native";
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

  if (loading || !student) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const tuition = student.currentTuition;

  return (
    <ScrollView className="flex-1 bg-slate-50">
      {/* Header Sinh viên */}
      <View className="bg-slate-900 px-5 pt-10 pb-6 rounded-b-3xl">
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center">
            <View className="w-2 h-2 rounded-full bg-emerald-400 mr-2" />
            <Text className="text-xs text-slate-300">Cổng thông tin Sinh viên</Text>
          </View>
          <TouchableOpacity onPress={logout} className="flex-row items-center">
            <Ionicons name="log-out-outline" size={16} color="#f87171" />
            <Text className="text-xs text-rose-400 font-bold ml-1">Đăng xuất</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center">
          <Image
            source={{ uri: student.avatar }}
            className="w-16 h-16 rounded-full border-2 border-blue-400 mr-4"
          />
          <View className="flex-1">
            <Text className="text-lg font-bold text-white">{student.fullName}</Text>
            <Text className="text-xs text-blue-200 mt-0.5">
              MSSV: {student.studentCode} • Lớp: {student.className}
            </Text>
            <Text className="text-xs text-slate-300 mt-0.5">
              {student.major} • CVHT: {student.advisorName}
            </Text>
          </View>
        </View>
      </View>

      <View className="p-4">
        {/* NÚT MỞ THẺ SINH VIÊN NHANH */}
        <TouchableOpacity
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
            <Text className="text-[11px] text-slate-400 font-semibold uppercase">GPA Tích lũy</Text>
            <Text className="text-2xl font-black text-blue-600 mt-1">
              {student.gpa10.toFixed(2)}
            </Text>
            <Text className="text-[11px] text-slate-500 mt-0.5">
              Hệ 4: {student.gpa4.toFixed(2)} ({student.totalCredits} TC)
            </Text>
          </View>

          <View className="flex-1 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
            <Text className="text-[11px] text-slate-400 font-semibold uppercase">Điểm Rèn Luyện</Text>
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
          <View>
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
            className={`px-3 py-1 rounded-full ${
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

        {/* Nút Xem Hồ sơ & Bảng điểm đầy đủ */}
        <TouchableOpacity
          onPress={() => navigation.navigate("StudentDetail", { studentId: student.id, student })}
          className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mt-3"
        >
          <View className="flex-row items-center flex-1">
            <View className="w-10 h-10 bg-indigo-50 rounded-xl items-center justify-center mr-3">
              <Ionicons name="newspaper-outline" size={20} color="#4f46e5" />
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

        {/* Nút Gửi & Theo dõi Đơn từ Học vụ */}
        <TouchableOpacity
          onPress={() => navigation.navigate("StudentRequests")}
          className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mt-3 mb-6"
        >
          <View className="flex-row items-center flex-1">
            <View className="w-10 h-10 bg-emerald-50 rounded-xl items-center justify-center mr-3">
              <Ionicons name="document-text-outline" size={20} color="#059669" />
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
      </View>
    </ScrollView>
  );
}
