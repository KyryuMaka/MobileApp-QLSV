import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Linking,
  Modal,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import StudentCard from "../components/StudentCard";
import { useAuth } from "../context/AuthContext";
import { fetchStudents } from "../services/api"; // <-- Gọi qua Service

export default function StudentListScreen({ navigation }) {
  const { user, logout } = useAuth();

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [selectedStudentForAction, setSelectedStudentForAction] = useState(null);

  // Tải dữ liệu từ API
  const loadData = async () => {
    try {
      const data = await fetchStudents();
      setStudents(data);
    } catch (error) {
      console.error("Lỗi tải danh sách:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    // Tự động fetch lại mỗi khi quay lại màn hình này (sau khi thêm/sửa)
    const unsubscribe = navigation.addListener("focus", () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const filteredStudents = students.filter((item) => {
    const matchesSearch =
      item.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.studentCode.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter =
      selectedFilter === "all" ? true : item.status === selectedFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={["top", "left", "right"]}>
      {/* Header User */}
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-slate-900">
        <View className="flex-row items-center">
          <View className="w-2 h-2 rounded-full bg-emerald-400 mr-2" />
          <Text className="text-xs text-slate-300">
            Xin chào: <Text className="font-bold text-white">{user?.name || "Người dùng"}</Text> ({user?.role})
          </Text>
        </View>
        <TouchableOpacity onPress={logout} className="flex-row items-center">
          <Ionicons name="log-out-outline" size={16} color="#f87171" />
          <Text className="text-xs text-rose-400 font-bold ml-1">Thoát</Text>
        </TouchableOpacity>
      </View>

      {/* Banner Chuyển nhanh sang Analytics */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => navigation.navigate("HubTab", { screen: "AnalyticsDashboardScreen" })}
        className="px-4 py-3 bg-blue-50 border-b border-blue-100 flex-row justify-between items-center"
      >
        <View className="flex-row items-center flex-1 pr-2">
          <View className="w-8 h-8 rounded-xl bg-blue-600 items-center justify-center mr-2.5 shadow-sm">
            <Ionicons name="stats-chart" size={16} color="#ffffff" />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-bold text-blue-900 leading-snug">
              Trung Tâm Báo Cáo & Phân Tích Chỉ Số Khoa
            </Text>
            <Text className="text-[11px] text-blue-600 mt-0.5">
              Phân phối GPA, tỷ lệ tốt nghiệp, ĐRL & việc làm
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#2563eb" />
      </TouchableOpacity>

      {/* Tìm kiếm & Lọc */}
      <View className="p-4 bg-white border-b border-slate-200">
        <View className="flex-row items-center bg-slate-100 rounded-xl px-3 py-2.5">
          <Ionicons name="search" size={18} color="#64748b" />
          <TextInput
            placeholder="Tìm theo tên hoặc mã sinh viên..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            className="flex-1 ml-2 text-slate-800 text-sm"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View className="flex-row mt-3">
          {[
            { key: "all", label: "Tất cả" },
            { key: "active", label: "Đang học" },
            { key: "on_leave", label: "Bảo lưu" },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setSelectedFilter(tab.key)}
              className={`px-3 py-1.5 rounded-full mr-2 ${
                selectedFilter === tab.key ? "bg-blue-600" : "bg-slate-100"
              }`}
            >
              <Text className={`text-xs font-semibold ${selectedFilter === tab.key ? "text-white" : "text-slate-600"}`}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Danh sách hoặc Vòng xoay Loading */}
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2563eb" />
          <Text className="text-xs text-slate-400 mt-2">Đang tải danh sách sinh viên...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredStudents}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <StudentCard
              student={item}
              onPress={() => navigation.navigate("StudentDetail", { student: item })}
              onLongPress={() => setSelectedStudentForAction(item)}
            />
          )}
          contentContainerStyle={{ paddingVertical: 8, paddingBottom: 80 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}

      {/* Nút FAB Thêm Sinh Viên (Admin) */}
      {user?.role === "admin" && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.navigate("StudentForm", { mode: "create" })}
          className="absolute bottom-6 right-6 w-14 h-14 bg-blue-600 rounded-full items-center justify-center shadow-lg shadow-blue-500/40"
        >
          <Ionicons name="add" size={30} color="#ffffff" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}