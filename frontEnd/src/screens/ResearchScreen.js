import React, { useState } from "react";
import { View, Text, FlatList, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SCIENTIFIC_RESEARCH } from "../data/facultyData";

export default function ResearchScreen() {
  const [research] = useState(SCIENTIFIC_RESEARCH);

  return (
    <View className="flex-1 bg-slate-50">
      <FlatList
        data={research}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 12 }}
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
            <View className="flex-row items-start justify-between">
              <Text className="text-sm font-bold text-slate-800 flex-1 pr-2">
                {item.title}
              </Text>
              <View
                className={`px-2 py-0.5 rounded-full ${
                  item.status === "approved" ? "bg-emerald-100" : "bg-amber-100"
                }`}
              >
                <Text
                  className={`text-[10px] font-bold ${
                    item.status === "approved"
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  {item.status === "approved" ? "Đã nghiệm thu" : "Đang xét duyệt"}
                </Text>
              </View>
            </View>

            <View className="mt-2 space-y-1">
              <Text className="text-xs text-slate-600">
                <Text className="font-semibold text-slate-700">Chủ nhiệm: </Text>
                {item.leadStudent} ({item.studentCode})
              </Text>
              <Text className="text-xs text-slate-600">
                <Text className="font-semibold text-slate-700">GV Hướng dẫn: </Text>
                {item.mentor}
              </Text>
              <View className="flex-row items-center pt-1">
                <Ionicons name="trophy" size={14} color="#d97706" />
                <Text className="text-xs font-semibold text-amber-700 ml-1">
                  {item.award}
                </Text>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}