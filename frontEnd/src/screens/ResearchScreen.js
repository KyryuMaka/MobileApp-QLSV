import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { fetchResearch } from "../services/api";

const getResearchStatusBadge = (status) => {
  switch (status) {
    case "finished":
      return { label: "Đã hoàn thành", bg: "bg-emerald-100", text: "text-emerald-700" };
    case "approved":
      return { label: "Đã nghiệm thu", bg: "bg-blue-100", text: "text-blue-700" };
    case "reviewing":
      return { label: "Đang xét duyệt", bg: "bg-amber-100", text: "text-amber-700" };
    default:
      return { label: "Khác", bg: "bg-slate-100", text: "text-slate-700" };
  }
};

export default function ResearchScreen() {
  const { user } = useAuth();
  const [research, setResearch] = useState([]);
  const [loading, setLoading] = useState(true);
  const [onlyMine, setOnlyMine] = useState(user?.role === "lecturer");

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchResearch(onlyMine && user?.lecturerId ? { mentorId: user.lecturerId } : {})
      .then((data) => {
        if (mounted) setResearch(data);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [onlyMine, user?.lecturerId]);

  return (
    <View className="flex-1 bg-slate-50">
      {user?.role === "lecturer" && (
        <View className="flex-row p-3 bg-white border-b border-slate-200">
          {[
            { key: true, label: "Đề tài tôi hướng dẫn" },
            { key: false, label: "Toàn khoa" },
          ].map((tab) => (
            <TouchableOpacity
              key={String(tab.key)}
              onPress={() => setOnlyMine(tab.key)}
              className={`px-3 py-1.5 rounded-full mr-2 ${
                onlyMine === tab.key ? "bg-indigo-600" : "bg-slate-100"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  onlyMine === tab.key ? "text-white" : "text-slate-600"
                }`}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={research}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 12 }}
          renderItem={({ item }) => {
            const badge = getResearchStatusBadge(item.status);
            return (
              <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
                <View className="flex-row items-start justify-between">
                  <Text className="text-sm font-bold text-slate-800 flex-1 pr-2">
                    {item.title}
                  </Text>
                  <View className={`px-2 py-0.5 rounded-full ${badge.bg}`}>
                    <Text className={`text-[10px] font-bold ${badge.text}`}>
                      {badge.label}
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
            );
          }}
        />
      )}
    </View>
  );
}
