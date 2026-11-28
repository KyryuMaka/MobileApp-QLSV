import React from "react";
import { View, Text, FlatList, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FACULTY_EVENTS } from "../data/facultyData";

export default function EventsScreen() {
  const handleOpenScanner = (eventTitle) => {
    Alert.alert(
      "Điểm danh sự kiện",
      `Khởi động Camera quét mã QR điểm danh cho:\n"${eventTitle}"`,
      [{ text: "Đóng" }]
    );
  };

  return (
    <View className="flex-1 bg-slate-50">
      <FlatList
        data={FACULTY_EVENTS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 14 }}
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
            <View className="flex-row justify-between items-start">
              <Text className="text-sm font-bold text-slate-800 flex-1 pr-2">
                {item.title}
              </Text>
              <View className="bg-blue-50 px-2 py-1 rounded-lg border border-blue-100">
                <Text className="text-[10px] font-bold text-blue-600">
                  +{item.points} ĐRL
                </Text>
              </View>
            </View>

            <View className="mt-2 space-y-1">
              <Text className="text-xs text-slate-600">
                <Ionicons name="time-outline" size={12} color="#64748b" /> {item.date}
              </Text>
              <Text className="text-xs text-slate-600">
                <Ionicons name="location-outline" size={12} color="#64748b" /> {item.location}
              </Text>
              <Text className="text-xs text-slate-600">
                <Ionicons name="people-outline" size={12} color="#64748b" /> Đã đăng ký: {item.registeredCount} SV
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => handleOpenScanner(item.title)}
              className="mt-3.5 bg-blue-600 py-2.5 rounded-xl flex-row justify-center items-center"
            >
              <Ionicons name="qr-code-outline" size={16} color="#ffffff" />
              <Text className="text-white text-xs font-bold ml-1.5">
                Quét QR Điểm Danh
              </Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}