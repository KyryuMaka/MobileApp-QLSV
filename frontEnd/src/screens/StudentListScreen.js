import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Alert,
  Image,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import TextInput from "../components/AppTextInput";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import StudentCard from "../components/StudentCard";
import { useAuth } from "../context/AuthContext";
import {
  fetchStudents,
  deleteStudent,
  resetStudentPassword,
  hasPermission,
} from "../services/api";

const getRoleBannerMeta = (role) => {
  switch (role) {
    case "super_admin":
      return {
        label: "Quản trị Hệ thống • IT",
        dot: "bg-purple-400",
        badgeBg: "bg-purple-500/20 border-purple-400/40",
        badgeText: "text-purple-200",
      };
    case "admin":
      return {
        label: "Ban Chủ Nhiệm • Admin",
        dot: "bg-blue-400",
        badgeBg: "bg-blue-500/20 border-blue-400/40",
        badgeText: "text-blue-200",
      };
    default:
      return {
        label: "Giảng viên • CVHT",
        dot: "bg-indigo-400",
        badgeBg: "bg-indigo-500/20 border-indigo-400/40",
        badgeText: "text-indigo-200",
      };
  }
};

export default function StudentListScreen({ route, navigation }) {
  const { user } = useAuth();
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
  const canResetStudentPassword = hasPermission(user?.role, "student.reset_password");
  const canManageRoles = hasPermission(user?.role, "system.manage_roles");
  const roleMeta = getRoleBannerMeta(user?.role);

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

  const handleConfirmResetStudentPwd = (student) => {
    setSelectedStudentForAction(null);
    Alert.alert(
      "Reset mật khẩu sinh viên",
      `Đặt lại mật khẩu đăng nhập cho sinh viên ${student.fullName} (${student.studentCode}) về MSSV "${student.studentCode}"?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Reset mật khẩu",
          onPress: async () => {
            const res = await resetStudentPassword(student.id);
            if (!res.success) {
              Alert.alert("Không thể reset", res.message);
              return;
            }
            Alert.alert(
              "Thành công",
              res.message || `Đã đặt lại mật khẩu cho ${student.studentCode} về MSSV "${student.studentCode}".`
            );
          },
        },
      ]
    );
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
    <SafeAreaView className="flex-1 bg-slate-900" edges={["top"]}>
      <View className="flex-1 bg-slate-50">
        {/* Header gọn: tiêu đề + chạm avatar để mở màn Thông Tin */}
        <View className="bg-slate-900 px-5 pt-3 pb-5 rounded-b-3xl">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <View className="flex-row items-center mb-1.5">
                <View className={`w-2 h-2 rounded-full ${roleMeta.dot} mr-2`} />
                <Text className={`text-xs font-bold ${roleMeta.badgeText}`}>
                  {roleMeta.label}
                </Text>
              </View>
              <Text className="text-xl font-extrabold text-white">
                Danh Sách Sinh Viên
              </Text>
              <Text className="text-xs text-slate-300 mt-0.5">
                Khoa Công nghệ Thông tin • {filteredStudents.length} sinh viên
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigation.navigate("ProfileTab")}
              className="items-center"
            >
              {user?.avatar ? (
                <Image
                  source={{ uri: user.avatar }}
                  className="w-12 h-12 rounded-full border-2 border-blue-400 bg-slate-700"
                />
              ) : (
                <View className="w-12 h-12 rounded-full border-2 border-blue-400 bg-slate-800 items-center justify-center">
                  <Ionicons name="person" size={22} color="#93c5fd" />
                </View>
              )}
              <Text className="text-[10px] font-semibold text-slate-300 mt-1">
                Thông tin
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Banner đang lọc theo lớp (nếu đi từ ClassManagementScreen) */}
        {classFilterName && (
          <View className="mx-4 mt-3 px-4 py-3 bg-indigo-50 border border-indigo-200 rounded-2xl flex-row items-center justify-between">
            <Text className="text-xs font-bold text-indigo-800">
              Đang lọc theo lớp: {classFilterName}
            </Text>
            <TouchableOpacity
              onPress={() => navigation.setParams({ classId: null, className: null })}
              className="bg-indigo-600 px-3 py-1.5 rounded-xl"
            >
              <Text className="text-xs text-white font-bold">Xem tất cả</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Thanh lối tắt nhanh (Quản trị IT cho Super Admin + Báo cáo phân tích) */}
        <View className="px-4 pt-3 flex-row">
          {canManageRoles && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate("HubTab", { screen: "RoleManagementScreen" })}
              className="flex-1 mr-2 bg-purple-600 p-3.5 rounded-2xl flex-row items-center justify-between shadow-sm"
            >
              <View className="flex-row items-center flex-1">
                <View className="w-9 h-9 rounded-xl bg-white/20 items-center justify-center mr-2.5">
                  <Ionicons name="shield-checkmark" size={18} color="#ffffff" />
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-bold text-white" numberOfLines={1}>
                    Quản trị IT
                  </Text>
                  <Text className="text-[11px] text-purple-100 mt-0.5" numberOfLines={1}>
                    Tài khoản & RBAC
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#ffffff" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate("HubTab", { screen: "AnalyticsDashboardScreen" })}
            className="flex-1 bg-blue-600 p-3.5 rounded-2xl flex-row items-center justify-between shadow-sm"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-9 h-9 rounded-xl bg-white/20 items-center justify-center mr-2.5">
                <Ionicons name="stats-chart" size={18} color="#ffffff" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-white" numberOfLines={1}>
                  Báo Cáo Khoa
                </Text>
                <Text className="text-[11px] text-blue-100 mt-0.5" numberOfLines={1}>
                  GPA, ĐRL, học phí
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {/* Tìm kiếm & Bộ lọc */}
        <View className="px-4 pt-3 pb-3">
          <View className="flex-row items-center bg-white border border-slate-200 rounded-2xl px-3.5 py-3 shadow-sm">
            <Ionicons name="search" size={18} color="#64748b" />
            <TextInput
              placeholder="Tìm theo tên, MSSV hoặc lớp..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              className="flex-1 ml-2.5 text-slate-800 text-sm"
              placeholderTextColor="#94a3b8"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color="#94a3b8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Bộ lọc phạm vi cho Giảng viên / CVHT */}
          {user?.role === "lecturer" && !classFilterId && (
            <View className="flex-row mt-2.5 bg-slate-200 p-1 rounded-xl">
              {[
                { key: "advised", label: "Lớp tôi cố vấn" },
                { key: "all", label: "Toàn Khoa" },
              ].map((sc) => {
                const isActive = lecturerScope === sc.key;
                return (
                  <TouchableOpacity
                    key={sc.key}
                    onPress={() => setLecturerScope(sc.key)}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      borderRadius: 8,
                      alignItems: "center",
                      backgroundColor: isActive ? "#ffffff" : "transparent",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: isActive ? "#4338ca" : "#475569",
                      }}
                    >
                      {sc.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-2.5"
          >
            {[
              { key: "all", label: "Tất cả" },
              { key: "active", label: "Đang học" },
              { key: "on_leave", label: "Bảo lưu" },
              { key: "graduated", label: "Tốt nghiệp" },
            ].map((tab) => {
              const isActive = selectedFilter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setSelectedFilter(tab.key)}
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 9999,
                    marginRight: 8,
                    backgroundColor: isActive ? "#2563eb" : "#ffffff",
                    borderWidth: 1,
                    borderColor: isActive ? "#2563eb" : "#e2e8f0",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: isActive ? "#ffffff" : "#475569",
                    }}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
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
            contentContainerStyle={{ paddingBottom: 96 }}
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
                className="flex-row items-center py-3.5 border-b border-slate-100"
              >
                <Ionicons name="eye-outline" size={20} color="#2563eb" />
                <Text className="text-sm font-semibold text-slate-700 ml-3">
                  Xem hồ sơ & bảng điểm
                </Text>
              </TouchableOpacity>

              {canEditStudent && (
                <TouchableOpacity
                  onPress={() => {
                    const st = selectedStudentForAction;
                    setSelectedStudentForAction(null);
                    navigation.navigate("StudentForm", { mode: "edit", student: st });
                  }}
                  className="flex-row items-center py-3.5 border-b border-slate-100"
                >
                  <Ionicons name="create-outline" size={20} color="#4f46e5" />
                  <Text className="text-sm font-semibold text-slate-700 ml-3">
                    Chỉnh sửa thông tin
                  </Text>
                </TouchableOpacity>
              )}

              {canResetStudentPassword && (
                <TouchableOpacity
                  onPress={() => handleConfirmResetStudentPwd(selectedStudentForAction)}
                  className="flex-row items-center py-3.5 border-b border-slate-100"
                >
                  <Ionicons name="key-outline" size={20} color="#d97706" />
                  <Text className="text-sm font-semibold text-amber-700 ml-3">
                    Reset mật khẩu sinh viên
                  </Text>
                </TouchableOpacity>
              )}

              {canDeleteStudent && (
                <TouchableOpacity
                  onPress={() => handleConfirmDelete(selectedStudentForAction)}
                  className="flex-row items-center py-3.5"
                >
                  <Ionicons name="trash-outline" size={20} color="#e11d48" />
                  <Text className="text-sm font-semibold text-rose-600 ml-3">Xóa sinh viên</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                onPress={() => setSelectedStudentForAction(null)}
                className="mt-3 bg-slate-100 py-3.5 rounded-xl items-center"
              >
                <Text className="text-xs font-bold text-slate-600">Đóng</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Nút FAB Thêm Sinh Viên (theo quyền RBAC: student.create) */}
        {canCreateStudent && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate("StudentForm", { mode: "create" })}
            className="absolute bottom-6 right-5 bg-blue-600 px-4 py-3.5 rounded-full flex-row items-center shadow-lg shadow-blue-500/40"
          >
            <Ionicons name="add" size={22} color="#ffffff" />
            <Text className="text-white font-bold text-xs ml-1">Thêm SV</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}
