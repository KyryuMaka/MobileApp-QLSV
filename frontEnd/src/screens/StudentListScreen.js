import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import StudentCard from "../components/StudentCard";
import { useAuth } from "../context/AuthContext";
import { fetchStudents, deleteStudent, hasPermission } from "../services/api";

export default function StudentListScreen({ route, navigation }) {
  const { user, logout } = useAuth();
  const classFilterId = route?.params?.classId || null;
  const classFilterName = route?.params?.className || null;

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [lecturerScope, setLecturerScope] = useState(
    user?.role === "lecturer" && !classFilterId ? "advised" : "all"
  );
  const [selectedStudentForAction, setSelectedStudentForAction] = useState(null);

  const canCreateStudent = hasPermission(user?.role, "student.create");
  const canEditStudent = hasPermission(user?.role, "student.edit");
  const canDeleteStudent = hasPermission(user?.role, "student.delete");

  const loadData = async () => {
    try {
      const params = {};
      if (classFilterId) {
        params.classId = classFilterId;
      } else if (user?.role === "lecturer" && lecturerScope === "advised") {
        params.advisorId = user.lecturerId;
      }
      const data = await fetchStudents(params);
      setStudents(data);
    } catch (error) {
      console.error("Lỗi tải danh sách:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation, classFilterId, lecturerScope]);

  useEffect(() => {
    loadData();
  }, [classFilterId, lecturerScope]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleConfirmDelete = (student) => {
    setSelectedStudentForAction(null);
    Alert.alert(
      "Xác nhận xóa",
      `Bạn có chắc muốn xóa hồ sơ sinh viên ${student.fullName} (${student.studentCode})? Dữ liệu điểm và học vụ liên quan cũng sẽ bị xóa.`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            await deleteStudent(student.id);
            loadData();
          },
        },
      ]
    );
  };

  const filteredStudents = students.filter((item) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      item.fullName.toLowerCase().includes(q) ||
      item.studentCode.toLowerCase().includes(q) ||
      (item.className || "").toLowerCase().includes(q);
    const matchesFilter =
      selectedFilter === "all" ? true : item.status === selectedFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={["top", "left", "right"]}>
      {/* Header User */}
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-slate-900">
        <View className="flex-row items-center flex-1 pr-2">
          <View className="w-2 h-2 rounded-full bg-emerald-400 mr-2" />
          <Text className="text-xs text-slate-300" numberOfLines={1}>
            Xin chào: <Text className="font-bold text-white">{user?.name || "Người dùng"}</Text>
          </Text>
        </View>
        <TouchableOpacity onPress={logout} className="flex-row items-center">
          <Ionicons name="log-out-outline" size={16} color="#f87171" />
          <Text className="text-xs text-rose-400 font-bold ml-1">Thoát</Text>
        </TouchableOpacity>
      </View>

      {/* Banner đang lọc theo lớp (nếu đi từ ClassManagementScreen) */}
      {classFilterName && (
        <View className="px-4 py-2.5 bg-indigo-50 border-b border-indigo-100 flex-row items-center justify-between">
          <Text className="text-xs font-bold text-indigo-800">
            Đang lọc theo lớp: {classFilterName}
          </Text>
          <TouchableOpacity
            onPress={() => navigation.setParams({ classId: null, className: null })}
            className="bg-indigo-600 px-2.5 py-1 rounded-lg"
          >
            <Text className="text-[11px] text-white font-bold">Xem tất cả</Text>
          </TouchableOpacity>
        </View>
      )}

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
              Phân phối GPA, tỷ lệ học phí, ĐRL & OJT từ dữ liệu thật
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
            placeholder="Tìm theo tên, MSSV hoặc lớp..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            className="flex-1 ml-2 text-slate-800 text-sm"
            placeholderTextColor="#94a3b8"
          />
        </View>

        {/* Bộ lọc phạm vi cho Giảng viên / CVHT */}
        {user?.role === "lecturer" && !classFilterId && (
          <View className="flex-row mt-2.5">
            {[
              { key: "advised", label: "Lớp tôi cố vấn" },
              { key: "all", label: "Toàn Khoa" },
            ].map((sc) => (
              <TouchableOpacity
                key={sc.key}
                onPress={() => setLecturerScope(sc.key)}
                className={`px-3 py-1 rounded-lg mr-2 border ${
                  lecturerScope === sc.key
                    ? "bg-indigo-50 border-indigo-500"
                    : "bg-white border-slate-200"
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    lecturerScope === sc.key ? "text-indigo-700" : "text-slate-600"
                  }`}
                >
                  {sc.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View className="flex-row mt-3">
          {[
            { key: "all", label: "Tất cả" },
            { key: "active", label: "Đang học" },
            { key: "on_leave", label: "Bảo lưu" },
            { key: "graduated", label: "Tốt nghiệp" },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setSelectedFilter(tab.key)}
              className={`px-3 py-1.5 rounded-full mr-2 ${
                selectedFilter === tab.key ? "bg-blue-600" : "bg-slate-100"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  selectedFilter === tab.key ? "text-white" : "text-slate-600"
                }`}
              >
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
          ListEmptyComponent={
            <View className="items-center justify-center py-16">
              <Ionicons name="people-outline" size={38} color="#94a3b8" />
              <Text className="text-sm font-semibold text-slate-500 mt-2">
                Không tìm thấy sinh viên phù hợp
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <StudentCard
              student={item}
              onPress={() =>
                navigation.navigate("StudentDetail", { studentId: item.id, student: item })
              }
              onLongPress={() => setSelectedStudentForAction(item)}
            />
          )}
          contentContainerStyle={{ paddingVertical: 8, paddingBottom: 90 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}

      {/* Modal thao tác nhanh khi nhấn giữ thẻ sinh viên */}
      <Modal
        visible={Boolean(selectedStudentForAction)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedStudentForAction(null)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setSelectedStudentForAction(null)}
          className="flex-1 bg-black/40 justify-end"
        >
          <View className="bg-white rounded-t-3xl p-5">
            <Text className="text-base font-bold text-slate-800">
              {selectedStudentForAction?.fullName}
            </Text>
            <Text className="text-xs text-slate-500 mb-4">
              {selectedStudentForAction?.studentCode} • Lớp {selectedStudentForAction?.className}
            </Text>

            <TouchableOpacity
              onPress={() => {
                const st = selectedStudentForAction;
                setSelectedStudentForAction(null);
                navigation.navigate("StudentDetail", { studentId: st.id, student: st });
              }}
              className="flex-row items-center py-3 border-b border-slate-100"
            >
              <Ionicons name="eye-outline" size={20} color="#2563eb" />
              <Text className="text-sm font-semibold text-slate-700 ml-3">Xem hồ sơ & bảng điểm</Text>
            </TouchableOpacity>

            {canEditStudent && (
              <TouchableOpacity
                onPress={() => {
                  const st = selectedStudentForAction;
                  setSelectedStudentForAction(null);
                  navigation.navigate("StudentForm", { mode: "edit", student: st });
                }}
                className="flex-row items-center py-3 border-b border-slate-100"
              >
                <Ionicons name="create-outline" size={20} color="#4f46e5" />
                <Text className="text-sm font-semibold text-slate-700 ml-3">Chỉnh sửa thông tin</Text>
              </TouchableOpacity>
            )}

            {canDeleteStudent && (
              <TouchableOpacity
                onPress={() => handleConfirmDelete(selectedStudentForAction)}
                className="flex-row items-center py-3"
              >
                <Ionicons name="trash-outline" size={20} color="#e11d48" />
                <Text className="text-sm font-semibold text-rose-600 ml-3">Xóa sinh viên</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={() => setSelectedStudentForAction(null)}
              className="mt-3 bg-slate-100 py-3 rounded-xl items-center"
            >
              <Text className="text-xs font-bold text-slate-600">Đóng</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Nút FAB Thêm Sinh Viên (theo quyền RBAC: student.create) */}
      {canCreateStudent && (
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
