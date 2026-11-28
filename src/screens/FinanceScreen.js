import React, { useState } from "react";
import { View, Text, FlatList, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TUITION_AND_SCHOLARSHIPS } from "../data/facultyData";

export default function FinanceScreen() {
  const [data] = useState(TUITION_AND_SCHOLARSHIPS);
  const [tab, setTab] = useState("all");

  const filtered = data.filter((item) => {
    if (tab === "unpaid") return item.tuitionStatus === "unpaid";
    if (tab === "scholarship") return item.scholarship !== null;
    return true;
  });

  const handleRemindDebt = (student) => {
    Alert.alert(
      "Gửi thông báo nợ phí",
      `Gửi nhắc nhở số tiền nợ ${student.tuitionDebt.toLocaleString("vi-VN")} đ tới phụ huynh & sinh viên ${student.studentName}?`,
      [{ text: "Hủy" }, { text: "Gửi nhắc nhở", onPress: () => {} }]
    );
  };

  return (
    <View className="flex-1 bg-slate-50">
      {/* Tab Filter */}
      <View className="flex-row p-3 bg-white border-b border-slate-200">
        {[
          { key: "all", label: "Tất cả" },
          { key: "unpaid", label: "Nợ học phí" },
          { key: "scholarship", label: "Đạt học bổng" },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            onPress={() => setTab(t.key)}
            className={`px-3 py-1.5 rounded-full mr-2 ${
              tab === t.key ? "bg-blue-600" : "bg-slate-100"
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                tab === t.key ? "text-white" : "text-slate-600"
              }`}
            >
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 12 }}
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
            <View className="flex-row justify-between items-start">
              <View>
                <Text className="text-base font-bold text-slate-800">
                  {item.studentName}
                </Text>
                <Text className="text-xs text-slate-400">
                  {item.studentCode} • Lớp: {item.className}
                </Text>
              </View>

              <View
                className={`px-2 py-0.5 rounded-full ${
                  item.tuitionStatus === "paid" ? "bg-emerald-100" : "bg-rose-100"
                }`}
              >
                <Text
                  className={`text-[11px] font-bold ${
                    item.tuitionStatus === "paid"
                      ? "text-emerald-700"
                      : "text-rose-700"
                  }`}
                >
                  {item.tuitionStatus === "paid" ? "Đã nộp đủ" : "Còn nợ phí"}
                </Text>
              </View>
            </View>

            {item.tuitionDebt > 0 && (
              <View className="mt-2.5 bg-rose-50 p-2.5 rounded-xl border border-rose-100 flex-row justify-between items-center">
                <Text className="text-xs text-rose-700">
                  Còn nợ:{" "}
                  <Text className="font-bold">
                    {item.tuitionDebt.toLocaleString("vi-VN")} đ
                  </Text>
                </Text>
                <TouchableOpacity
                  onPress={() => handleRemindDebt(item)}
                  className="bg-rose-600 px-3 py-1 rounded-lg"
                >
                  <Text className="text-white text-[11px] font-bold">Nhắc nợ</Text>
                </TouchableOpacity>
              </View>
            )}

            {item.scholarship && (
              <View className="mt-2.5 bg-blue-50 p-2.5 rounded-xl border border-blue-100 flex-row items-center">
                <Ionicons name="ribbon-outline" size={18} color="#2563eb" />
                <Text className="text-xs text-blue-800 font-medium ml-2 flex-1">
                  {item.scholarship}
                </Text>
              </View>
            )}
          </View>
        )}
      />
    </View>
  );
}