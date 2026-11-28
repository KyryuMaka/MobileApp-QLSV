import React, { useState } from "react";
import { View, Text, FlatList, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { STUDENT_REQUESTS } from "../data/facultyData";

export default function RequestsScreen() {
  const [requests, setRequests] = useState(STUDENT_REQUESTS);

  const handleAction = (id, newStatus) => {
    Alert.alert(
      "Xác nhận",
      `Bạn muốn ${newStatus === "approved" ? "Duyệt" : "Từ chối"} đơn này?`,
      [
        { text: "Hủy" },
        {
          text: "Đồng ý",
          onPress: () => {
            setRequests((prev) =>
              prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
            );
          },
        },
      ]
    );
  };

  return (
    <View className="flex-1 bg-slate-50">
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 14 }}
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
            <View className="flex-row justify-between items-start mb-2">
              <View className="flex-1 pr-2">
                <Text className="text-sm font-bold text-slate-800">
                  {item.type}
                </Text>
                <Text className="text-xs text-slate-500 mt-0.5">
                  SV: {item.studentName} ({item.studentCode}) • Ngày nộp: {item.submittedDate}
                </Text>
              </View>
              <View
                className={`px-2 py-0.5 rounded-full ${
                  item.status === "approved"
                    ? "bg-emerald-100"
                    : item.status === "rejected"
                    ? "bg-rose-100"
                    : "bg-amber-100"
                }`}
              >
                <Text
                  className={`text-[10px] font-bold ${
                    item.status === "approved"
                      ? "text-emerald-700"
                      : item.status === "rejected"
                      ? "text-rose-700"
                      : "text-amber-700"
                  }`}
                >
                  {item.status === "approved"
                    ? "Đã duyệt"
                    : item.status === "rejected"
                    ? "Từ chối"
                    : "Chờ duyệt"}
                </Text>
              </View>
            </View>

            <View className="bg-slate-50 p-3 rounded-xl my-2">
              <Text className="text-xs text-slate-600">
                <Text className="font-semibold text-slate-700">Lý do: </Text>
                {item.reason}
              </Text>
            </View>

            {item.status === "pending" && (
              <View className="flex-row space-x-2 mt-2">
                <TouchableOpacity
                  onPress={() => handleAction(item.id, "approved")}
                  className="flex-1 bg-emerald-600 py-2.5 rounded-xl items-center mr-2"
                >
                  <Text className="text-white text-xs font-bold">Chấp thuận</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleAction(item.id, "rejected")}
                  className="flex-1 bg-rose-50 border border-rose-200 py-2.5 rounded-xl items-center"
                >
                  <Text className="text-rose-600 text-xs font-bold">Từ chối</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      />
    </View>
  );
}