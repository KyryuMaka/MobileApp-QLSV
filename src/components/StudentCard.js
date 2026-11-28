import React from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const getStatusBadge = (status) => {
  switch (status) {
    case "active":
      return { label: "Đang học", bg: "bg-emerald-100", text: "text-emerald-700" };
    case "on_leave":
      return { label: "Bảo lưu", bg: "bg-amber-100", text: "text-amber-700" };
    case "graduated":
      return { label: "Tốt nghiệp", bg: "bg-blue-100", text: "text-blue-700" };
    default:
      return { label: "Khác", bg: "bg-slate-100", text: "text-slate-700" };
  }
};

export default function StudentCard({ student, onPress, onLongPress }) {
  const badge = getStatusBadge(student.status);

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      onLongPress={onLongPress}
      className="bg-white mx-4 my-2 p-4 rounded-2xl shadow-sm border border-slate-100 flex-row items-center justify-between"
    >
      <View className="flex-row items-center flex-1 pr-2">
        <Image
          source={{ uri: student.avatar }}
          className="w-14 h-14 rounded-full bg-slate-200 mr-3 border border-slate-100"
        />
        <View className="flex-1">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-base font-semibold text-slate-800" numberOfLines={1}>
              {student.fullName}
            </Text>
          </View>

          <View className="flex-row items-center space-x-2">
            <Text className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
              {student.studentCode}
            </Text>
            <Text className="text-xs text-slate-500 font-medium ml-2">
              Khóa {student.courseYear}
            </Text>
          </View>

          <Text className="text-xs text-slate-500 mt-1" numberOfLines={1}>
            {student.major}
          </Text>
        </View>
      </View>

      <View className="items-end justify-between self-stretch py-1">
        <View className={`px-2 py-1 rounded-full ${badge.bg}`}>
          <Text className={`text-[10px] font-bold ${badge.text}`}>
            {badge.label}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
      </View>
    </TouchableOpacity>
  );
}