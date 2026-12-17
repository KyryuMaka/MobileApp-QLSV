import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { fetchInternships } from "../services/api";

export default function InternshipScreen() {
  const { user } = useAuth();
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [onlyMine, setOnlyMine] = useState(user?.role === "lecturer");

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchInternships(onlyMine && user?.lecturerId ? { supervisorId: user.lecturerId } : {})
      .then((data) => {
        if (mounted) setInternships(data);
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
            { key: true, label: "SV tôi phụ trách" },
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
          data={internships}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14 }}
          ListEmptyComponent={
            <View className="items-center py-14">
              <Text className="text-xs text-slate-400">Không có sinh viên thực tập.</Text>
            </View>
          }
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
      )}
    </View>
  );
}
