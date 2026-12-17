import React, { useState, useEffect } from "react";
import { View, Text, Image, ScrollView, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { fetchStudentById } from "../services/api";
import BarcodeView from "../components/BarcodeView";

export default function StudentIdCardScreen() {
  const { user } = useAuth();
  const [currentStudent, setCurrentStudent] = useState(null);

  useEffect(() => {
    let mounted = true;
    fetchStudentById(user?.studentId || user?.studentCode || "stu1").then((data) => {
      if (mounted) setCurrentStudent(data);
    });
    return () => {
      mounted = false;
    };
  }, [user?.studentId, user?.studentCode]);

  if (!currentStudent) {
    return (
      <View className="flex-1 bg-slate-100 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 16,
      }}
      className="bg-slate-100"
    >
      <Text className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
        Xuất trình thẻ khi vào cổng & điểm danh sự kiện
      </Text>

      {/* THẺ SINH VIÊN */}
      <View className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-xl border border-slate-200">
        {/* Header Thẻ */}
        <View className="bg-blue-700 px-5 py-4 flex-row items-center justify-between">
          <View className="flex-row items-center">
            <View className="w-10 h-10 bg-white/20 rounded-xl items-center justify-center mr-3">
              <Ionicons name="school" size={24} color="#ffffff" />
            </View>
            <View>
              <Text className="text-white font-extrabold text-sm uppercase tracking-wide">
                Trường Đại Học
              </Text>
              <Text className="text-blue-100 text-[11px] font-medium">
                KHOA CÔNG NGHỆ THÔNG TIN
              </Text>
            </View>
          </View>
          <Ionicons name="wifi" size={20} color="#93c5fd" />
        </View>

        {/* Thân Thẻ */}
        <View className="p-5">
          <View className="flex-row mb-5">
            <Image
              source={{
                uri:
                  currentStudent.avatar ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
              }}
              className="w-24 h-32 rounded-2xl border-2 border-slate-200 mr-4 bg-slate-50"
            />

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
    </ScrollView>
  );
}
