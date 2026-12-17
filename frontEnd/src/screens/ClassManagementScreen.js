import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fetchClasses } from "../services/api";

export default function ClassManagementScreen({ navigation }) {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadClasses = async () => {
    try {
      const data = await fetchClasses();
      setClasses(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadClasses();
    });
    return unsubscribe;
  }, [navigation]);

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
        data={classes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 14 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() =>
              navigation.navigate("StudentsTab", {
                screen: "StudentList",
                params: { classId: item.id, className: item.className },
              })
            }
            className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm"
          >
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center">
                <View className="w-10 h-10 bg-blue-50 rounded-xl items-center justify-center mr-3">
                  <Ionicons name="people" size={20} color="#2563eb" />
                </View>
                <View>
                  <Text className="text-base font-bold text-slate-800">{item.className}</Text>
                  <Text className="text-xs text-blue-600 font-semibold">{item.major}</Text>
                </View>
              </View>
              <View className="bg-emerald-50 px-3 py-1 rounded-full">
                <Text className="text-xs font-bold text-emerald-700">
                  {item.totalStudents} SV
                </Text>
              </View>
            </View>

            <View className="bg-slate-50 p-3 rounded-xl mt-1">
              <Text className="text-xs text-slate-600">
                <Text className="font-semibold text-slate-700">Khóa học: </Text>
                {item.courseYear}
              </Text>
              <Text className="text-xs text-slate-600 mt-1">
                <Text className="font-semibold text-slate-700">Cố vấn học tập: </Text>
                {item.advisor}
              </Text>
              {item.advisorEmail ? (
                <Text className="text-[11px] text-slate-400 mt-0.5">{item.advisorEmail}</Text>
              ) : null}
            </View>

            <View className="flex-row items-center justify-end mt-2.5">
              <Text className="text-xs font-semibold text-blue-600 mr-1">
                Xem danh sách sinh viên lớp
              </Text>
              <Ionicons name="chevron-forward" size={14} color="#2563eb" />
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
