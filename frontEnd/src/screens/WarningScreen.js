import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { fetchWarnings, markWarningNotified, hasPermission } from "../services/api";

export default function WarningScreen() {
  const { user } = useAuth();
  const canNotify = hasPermission(user?.role, "warning.notify");
  const [warnings, setWarnings] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadWarnings = async () => {
    try {
      const data = await fetchWarnings();
      setWarnings(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWarnings();
  }, []);

  const handleNotify = (warning) => {
    Alert.alert(
      "Gửi thông báo",
      `Gửi giấy báo cảnh báo học vụ mức ${warning.warningLevel} về cho sinh viên ${warning.fullName}?`,
      [
        { text: "Hủy" },
        {
          text: "Gửi Email & SMS",
          onPress: async () => {
            await markWarningNotified(warning.id);
            loadWarnings();
          },
        },
      ]
    );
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
      <View className="bg-amber-50 p-4 border-b border-amber-200 flex-row items-center">
        <Ionicons name="warning-outline" size={24} color="#d97706" />
        <View className="ml-3 flex-1">
          <Text className="text-xs font-bold text-amber-900">
            DANH SÁCH XÉT CẢNH BÁO HỌC VỤ
          </Text>
          <Text className="text-[11px] text-amber-700 mt-0.5">
            Cần rà soát và gửi thông báo nhắc nhở trước ngày bắt đầu học kỳ mới.
          </Text>
        </View>
      </View>

      <FlatList
        data={warnings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 12 }}
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-2xl mb-3 border border-red-100 shadow-sm">
            <View className="flex-row justify-between items-center mb-2">
              <View>
                <Text className="text-base font-bold text-slate-800">
                  {item.fullName}
                </Text>
                <Text className="text-xs text-slate-400">
                  {item.studentCode} • Lớp: {item.className}
                </Text>
              </View>
              <View className="bg-rose-100 px-2.5 py-1 rounded-full">
                <Text className="text-xs font-bold text-rose-700">
                  Mức {item.warningLevel}
                </Text>
              </View>
            </View>

            <View className="bg-slate-50 p-3 rounded-xl my-2">
              <Text className="text-xs text-slate-600">
                <Text className="font-semibold text-slate-700">Lý do: </Text>
                {item.reason}
              </Text>
              <View className="flex-row justify-between mt-2 pt-2 border-t border-slate-200">
                <Text className="text-xs text-slate-500">
                  GPA tích lũy:{" "}
                  <Text className="font-bold text-rose-600">{item.cumulativeGpa}</Text>
                </Text>
                <Text className="text-xs text-slate-500">
                  Số tín chỉ nợ:{" "}
                  <Text className="font-bold text-rose-600">{item.debtCredits} TC</Text>
                </Text>
              </View>
            </View>

            {item.notifiedAt ? (
              <View className="bg-emerald-50 border border-emerald-200 py-2.5 rounded-xl items-center flex-row justify-center mt-1">
                <Ionicons name="checkmark-circle-outline" size={16} color="#059669" />
                <Text className="text-emerald-700 font-semibold text-xs ml-1.5">
                  Đã gửi thông báo ngày {item.notifiedAt}
                </Text>
              </View>
            ) : canNotify ? (
              <TouchableOpacity
                onPress={() => handleNotify(item)}
                className="bg-rose-50 border border-rose-200 py-2.5 rounded-xl items-center flex-row justify-center mt-1"
              >
                <Ionicons name="mail-unread-outline" size={16} color="#e11d48" />
                <Text className="text-rose-600 font-semibold text-xs ml-1.5">
                  Gửi thông báo học vụ
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      />
    </View>
  );
}
