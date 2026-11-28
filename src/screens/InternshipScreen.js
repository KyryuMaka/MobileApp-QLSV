import React, { useState } from "react";
import { View, Text, FlatList, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { INTERNSHIPS } from "../data/facultyData";

export default function InternshipScreen() {
  const [internships] = useState(INTERNSHIPS);

  return (
    <View className="flex-1 bg-slate-50">
      <FlatList
        data={internships}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 14 }}
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
            <View className="flex-row justify-between items-start mb-2">
              <View className="flex-1">
                <Text className="text-base font-bold text-slate-800">
                  {item.studentName}
                </Text>
                <Text className="text-xs text-blue-600 font-semibold mt-0.5">
                  {item.studentCode} • {item.position}
                </Text>
              </View>
              <View
                className={`px-2.5 py-0.5 rounded-full ${
                  item.status === "completed" ? "bg-emerald-100" : "bg-amber-100"
                }`}
              >
                <Text
                  className={`text-[11px] font-bold ${
                    item.status === "completed" ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {item.status === "completed" ? "Đã hoàn thành" : "Đang thực tập"}
                </Text>
              </View>
            </View>

            <View className="bg-slate-50 p-3 rounded-xl space-y-1.5 mt-2">
              <View className="flex-row items-center">
                <Ionicons name="business-outline" size={16} color="#64748b" />
                <Text className="text-xs text-slate-700 ml-2 font-medium">
                  {item.company}
                </Text>
              </View>
              <View className="flex-row items-center">
                <Ionicons name="person-outline" size={16} color="#64748b" />
                <Text className="text-xs text-slate-600 ml-2">
                  Mentor DN: {item.companyMentor}
                </Text>
              </View>
              <View className="flex-row items-center">
                <Ionicons name="school-outline" size={16} color="#64748b" />
                <Text className="text-xs text-slate-600 ml-2">
                  GV Phụ trách: {item.facultySupervisor}
                </Text>
              </View>
            </View>

            <View className="flex-row justify-between items-center mt-3 pt-2 border-t border-slate-100">
              <Text className="text-xs text-slate-500">
                Điểm giữa kỳ:{" "}
                <Text className="font-bold text-slate-800">
                  {item.midtermScore ?? "--"}
                </Text>
              </Text>
              <Text className="text-xs text-slate-500">
                Điểm tổng kết:{" "}
                <Text className="font-bold text-blue-600">
                  {item.finalScore ?? "Chưa chấm"}
                </Text>
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}