import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { fetchFinance, markTuitionReminded, hasPermission } from "../services/api";

export default function FinanceScreen() {
  const { user } = useAuth();
  const canRemind = hasPermission(user?.role, "finance.remind");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");

  const loadFinance = async () => {
    try {
      const rows = await fetchFinance();
      setData(rows);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinance();
  }, []);

  const filtered = data.filter((item) => {
    if (tab === "unpaid") return item.tuitionStatus === "unpaid";
    if (tab === "scholarship") return item.scholarship !== null;
    return true;
  });

  const handleRemindDebt = (item) => {
    Alert.alert(
      "Gửi thông báo nợ phí",
      `Gửi nhắc nhở số tiền nợ ${item.tuitionDebt.toLocaleString("vi-VN")} đ tới phụ huynh & sinh viên ${item.studentName}?`,
      [
        { text: "Hủy" },
        {
          text: "Gửi nhắc nhở",
          onPress: async () => {
            await markTuitionReminded(item.id);
            loadFinance();
          },
        },
      ]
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

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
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
                  <View>
                    <Text className="text-xs text-rose-700">
                      Còn nợ:{" "}
                      <Text className="font-bold">
                        {item.tuitionDebt.toLocaleString("vi-VN")} đ
                      </Text>
                    </Text>
                    {item.lastRemindedAt && (
                      <Text className="text-[10px] text-rose-500 mt-0.5">
                        Đã nhắc ngày {item.lastRemindedAt}
                      </Text>
                    )}
                  </View>
                  {canRemind && (
                    <TouchableOpacity
                      onPress={() => handleRemindDebt(item)}
                      className="bg-rose-600 px-3 py-1 rounded-lg"
                    >
                      <Text className="text-white text-[11px] font-bold">
                        {item.lastRemindedAt ? "Nhắc lại" : "Nhắc nợ"}
                      </Text>
                    </TouchableOpacity>
                  )}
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
      )}
    </View>
  );
}
