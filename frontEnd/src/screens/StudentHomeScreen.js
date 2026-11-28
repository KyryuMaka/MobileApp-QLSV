import React from "react";
import { View, Text, ScrollView, TouchableOpacity, Image, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { MOCK_STUDENTS } from "../data/mockStudents";
import { TUITION_AND_SCHOLARSHIPS } from "../data/facultyData";

export default function StudentHomeScreen({ navigation }) {
  const { user, logout } = useAuth();

  const student =
    MOCK_STUDENTS.find((s) => s.studentCode === user?.studentCode) ||
    MOCK_STUDENTS[0];

  const tuition = TUITION_AND_SCHOLARSHIPS.find(
    (t) => t.studentCode === student.studentCode
  );

  return (
    <ScrollView className="flex-1 bg-slate-50">
      {/* Header Sinh viên */}
      <View className="bg-slate-900 px-5 pt-6 pb-6 rounded-b-3xl">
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
              MSSV: {student.studentCode} • Lớp: {student.className || "Chưa xếp"}
            </Text>
            <Text className="text-xs text-slate-300 mt-0.5">{student.major}</Text>
          </View>
        </View>
      </View>

      <View className="p-4 space-y-4">
        {/* NÚT MỞ THẺ SINH VIÊN NHANH */}
        <TouchableOpacity
          onPress={() => navigation.navigate("StudentIdCard")}
          className="bg-gradient-to-r bg-blue-600 p-4 rounded-2xl flex-row items-center justify-between shadow-md shadow-blue-500/20"
        >
          <View className="flex-row items-center flex-1">
            <View className="w-12 h-12 bg-white/20 rounded-xl items-center justify-center mr-3">
              <Ionicons name="barcode-outline" size={26} color="#ffffff" />
            </View>
            <View>
              <Text className="text-white font-bold text-base">Thẻ Sinh Viên Điện Tử</Text>
              <Text className="text-blue-100 text-xs mt-0.5">Mở mã vạch để điểm danh & vào thư viện</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ffffff" />
        </TouchableOpacity>

        {/* Thống kê học vụ cá nhân */}
        <View className="flex-row space-x-3 mt-3">
          <View className="flex-1 bg-white p-4 rounded-2xl border border-slate-100 mr-2 shadow-sm">
            <Text className="text-xs text-slate-400 font-semibold uppercase">GPA Tích lũy</Text>
            <Text className="text-2xl font-black text-blue-600 mt-1">
              {(
                student.grades.reduce((sum, g) => sum + g.score * g.credits, 0) /
                student.grades.reduce((sum, g) => sum + g.credits, 0)
              ).toFixed(2)}
            </Text>
            <Text className="text-[11px] text-slate-500 mt-0.5">Thang điểm 10</Text>
          </View>

          <View className="flex-1 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
            <Text className="text-xs text-slate-400 font-semibold uppercase">Tình trạng học phí</Text>
            <Text
              className={`text-base font-bold mt-2 ${
                tuition?.tuitionStatus === "paid" ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {tuition?.tuitionStatus === "paid" ? "Đã hoàn thành" : "Còn nợ học phí"}
            </Text>
            <Text className="text-[11px] text-slate-500 mt-0.5">Học kỳ hiện tại</Text>
          </View>
        </View>

        {/* Nút Xem Hồ sơ & Bảng điểm đầy đủ */}
        <TouchableOpacity
          onPress={() => navigation.navigate("StudentDetail", { student })}
          className="bg-white p-4 rounded-2xl border border-slate-100 flex-row items-center justify-between shadow-sm mt-3"
        >
          <View className="flex-row items-center">
            <View className="w-10 h-10 bg-indigo-50 rounded-xl items-center justify-center mr-3">
              <Ionicons name="newspaper-outline" size={20} color="#4f46e5" />
            </View>
            <View>
              <Text className="text-sm font-bold text-slate-800">Bảng Điểm & Chuẩn Đầu Ra</Text>
              <Text className="text-xs text-slate-400 mt-0.5">Tra cứu điểm các học phần, chứng chỉ</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}