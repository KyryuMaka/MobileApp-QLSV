import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from "react-native";
import { useAuth } from "../context/AuthContext";
import { fetchTheses } from "../services/api";

export default function ThesisScreen() {
  const { user } = useAuth();
  const [theses, setTheses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [onlyMine, setOnlyMine] = useState(user?.role === "lecturer");

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchTheses(onlyMine && user?.lecturerId ? { mentorId: user.lecturerId } : {})
      .then((data) => {
        if (mounted) setTheses(data);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [onlyMine, user?.lecturerId]);

  const filteredTheses = theses.filter((t) =>
    filter === "all" ? true : t.status === filter
  );

  return (
    <View className="flex-1 bg-slate-50">
      <View className="p-4 bg-white border-b border-slate-200">
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-base font-bold text-slate-800">
            Hội đồng & Đề tài Tốt nghiệp
          </Text>
          {user?.role === "lecturer" && (
            <TouchableOpacity
              onPress={() => setOnlyMine((prev) => !prev)}
              className={`px-2.5 py-1 rounded-lg border ${
                onlyMine ? "bg-indigo-50 border-indigo-500" : "bg-slate-50 border-slate-200"
              }`}
            >
              <Text
                className={`text-[11px] font-bold ${
                  onlyMine ? "text-indigo-700" : "text-slate-600"
                }`}
              >
                {onlyMine ? "Đề tài tôi hướng dẫn" : "Toàn khoa"}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <View className="flex-row">
          {[
            { key: "all", label: "Tất cả" },
            { key: "in_progress", label: "Đang thực hiện" },
            { key: "defended", label: "Đã bảo vệ" },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-full mr-2 ${
                filter === tab.key ? "bg-blue-600" : "bg-slate-100"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  filter === tab.key ? "text-white" : "text-slate-600"
                }`}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={filteredTheses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 12 }}
          ListEmptyComponent={
            <View className="items-center py-14">
              <Text className="text-xs text-slate-400">Không có đề tài phù hợp.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
              <View className="flex-row justify-between items-start mb-2">
                <Text className="text-sm font-bold text-slate-800 flex-1 pr-2">
                  {item.title}
                </Text>
                <View
                  className={`px-2 py-0.5 rounded-full ${
                    item.status === "defended" ? "bg-emerald-100" : "bg-blue-100"
                  }`}
                >
                  <Text
                    className={`text-[10px] font-bold ${
                      item.status === "defended" ? "text-emerald-700" : "text-blue-700"
                    }`}
                  >
                    {item.status === "defended" ? "Đã bảo vệ" : "Đang thực hiện"}
                  </Text>
                </View>
              </View>

              <View className="space-y-1 border-t border-slate-100 pt-2">
                <Text className="text-xs text-slate-600">
                  <Text className="font-semibold text-slate-700">Sinh viên: </Text>
                  {item.studentName} ({item.studentCode})
                </Text>
                <Text className="text-xs text-slate-600">
                  <Text className="font-semibold text-slate-700">GVHD: </Text>
                  {item.mentor}
                </Text>
                <Text className="text-xs text-slate-600">
                  <Text className="font-semibold text-slate-700">Hội đồng: </Text>
                  {item.councilRoom} • {item.defenseDate}
                </Text>
                {item.score != null && (
                  <Text className="text-xs font-bold text-emerald-600 pt-1">
                    Điểm hội đồng: {item.score} / 10
                  </Text>
                )}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}
