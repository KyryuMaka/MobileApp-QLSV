import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import {
  fetchEvents,
  toggleEventRegistration,
  checkInEvent,
} from "../services/api";

export default function EventsScreen() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadEvents = async () => {
    try {
      const data = await fetchEvents(isStudent ? { studentId: user?.studentId } : {});
      setEvents(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [user?.studentId, isStudent]);

  const handleToggleRegister = async (event) => {
    const res = await toggleEventRegistration(event.id, user?.studentId);
    if (!res.success && res.message) {
      Alert.alert("Thông báo", res.message);
      return;
    }
    loadEvents();
  };

  const handleCheckIn = async (event) => {
    if (isStudent) {
      Alert.alert(
        "Điểm danh sự kiện",
        `Xác nhận điểm danh sự kiện "${event.title}" để nhận +${event.points} Điểm Rèn Luyện?`,
        [
          { text: "Hủy" },
          {
            text: "Xác nhận",
            onPress: async () => {
              await checkInEvent(event.id, user?.studentId);
              loadEvents();
            },
          },
        ]
      );
    } else {
      Alert.alert(
        "Điểm danh sự kiện",
        `Mở bộ quét QR điểm danh cho:\n"${event.title}"\n(Đã check-in: ${event.checkedInCount}/${event.registeredCount} SV)`,
        [{ text: "Đóng" }]
      );
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <FlatList
        data={events}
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
                <Ionicons name="mic-outline" size={12} color="#64748b" /> Diễn giả: {item.speaker}
              </Text>
              <Text className="text-xs text-slate-600">
                <Ionicons name="time-outline" size={12} color="#64748b" /> {item.date}
              </Text>
              <Text className="text-xs text-slate-600">
                <Ionicons name="location-outline" size={12} color="#64748b" /> {item.location}
              </Text>
              <Text className="text-xs text-slate-600">
                <Ionicons name="people-outline" size={12} color="#64748b" /> Đăng ký:{" "}
                {item.registeredCount} SV • Đã điểm danh: {item.checkedInCount} SV
              </Text>
            </View>

            {isStudent ? (
              <View className="flex-row mt-3.5">
                {item.checkedIn ? (
                  <View className="flex-1 bg-emerald-50 border border-emerald-200 py-2.5 rounded-xl flex-row justify-center items-center">
                    <Ionicons name="checkmark-circle" size={16} color="#059669" />
                    <Text className="text-emerald-700 text-xs font-bold ml-1.5">
                      Đã điểm danh (+{item.points} ĐRL)
                    </Text>
                  </View>
                ) : (
                  <>
                    <TouchableOpacity
                      onPress={() => handleToggleRegister(item)}
                      className={`flex-1 py-2.5 rounded-xl items-center mr-2 border ${
                        item.isRegistered
                          ? "bg-slate-100 border-slate-200"
                          : "bg-white border-blue-600"
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          item.isRegistered ? "text-slate-600" : "text-blue-600"
                        }`}
                      >
                        {item.isRegistered ? "Hủy đăng ký" : "Đăng ký tham gia"}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleCheckIn(item)}
                      className="flex-1 bg-blue-600 py-2.5 rounded-xl flex-row justify-center items-center"
                    >
                      <Ionicons name="qr-code-outline" size={15} color="#ffffff" />
                      <Text className="text-white text-xs font-bold ml-1">Điểm danh</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => handleCheckIn(item)}
                className="mt-3.5 bg-blue-600 py-2.5 rounded-xl flex-row justify-center items-center"
              >
                <Ionicons name="qr-code-outline" size={16} color="#ffffff" />
                <Text className="text-white text-xs font-bold ml-1.5">
                  Quét QR Điểm Danh
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      />
    </View>
  );
}
