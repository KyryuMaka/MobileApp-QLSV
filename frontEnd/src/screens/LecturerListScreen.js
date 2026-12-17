import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  Linking,
  Modal,
  Alert,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import TextInput from "../components/AppTextInput";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import {
  hasPermission,
  fetchLecturers,
  createLecturer,
  updateLecturer,
  deleteLecturer,
  resetLecturerPassword,
} from "../services/api";

const DEGREE_OPTIONS = ["ThS.", "TS.", "PGS.TS.", "GS.TS."];
const TITLE_OPTIONS = ["Giảng viên", "Cố vấn học tập", "Phó Khoa", "Trưởng Khoa"];

export default function LecturerListScreen({ navigation }) {
  const { user } = useAuth();
  const canView = hasPermission(user?.role, "lecturer.view");
  const canCreate = hasPermission(user?.role, "lecturer.create");
  const canEdit = hasPermission(user?.role, "lecturer.edit");
  const canDelete = hasPermission(user?.role, "lecturer.delete");
  const canResetLecturerPassword = hasPermission(user?.role, "lecturer.reset_password");

  const [lecturers, setLecturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [degreeFilter, setDegreeFilter] = useState("all");

  // Modal Thêm / Sửa Giảng viên
  const [modalVisible, setModalVisible] = useState(false);
  const [editingLecturer, setEditingLecturer] = useState(null);
  const [form, setForm] = useState({
    lecturerCode: "",
    degree: "ThS.",
    fullName: "",
    title: "Giảng viên",
    email: "",
    phone: "",
  });

  const loadLecturers = async () => {
    try {
      const data = await fetchLecturers();
      setLecturers(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", () => {
      loadLecturers();
    });
    loadLecturers();
    return unsubscribe;
  }, [navigation]);

  if (!canView) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center p-6">
        <Ionicons name="lock-closed" size={44} color="#94a3b8" />
        <Text className="text-base font-bold text-slate-700 mt-3">
          Không có quyền truy cập
        </Text>
        <Text className="text-xs text-slate-500 text-center mt-1">
          Vai trò hiện tại không có quyền xem danh sách giảng viên (lecturer.view).
        </Text>
      </View>
    );
  }

  const openCreateModal = () => {
    setEditingLecturer(null);
    setForm({
      lecturerCode: "",
      degree: "ThS.",
      fullName: "",
      title: "Giảng viên",
      email: "",
      phone: "",
    });
    setModalVisible(true);
  };

  const openEditModal = (lec) => {
    setEditingLecturer(lec);
    setForm({
      lecturerCode: lec.lecturerCode,
      degree: lec.degree,
      fullName: lec.fullName,
      title: lec.title,
      email: lec.email || "",
      phone: lec.phone || "",
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.lecturerCode.trim() || !form.fullName.trim()) {
      Alert.alert("Thiếu thông tin", "Mã giảng viên và họ tên không được để trống!");
      return;
    }

    const res = editingLecturer
      ? await updateLecturer(editingLecturer.id, form, user?.id)
      : await createLecturer(form, user?.id);

    if (!res.success) {
      Alert.alert("Lỗi", res.message);
      return;
    }

    setModalVisible(false);
    loadLecturers();
  };

  const handleResetLecturerPwd = (lec) => {
    Alert.alert(
      "Reset mật khẩu giảng viên",
      `Đặt lại mật khẩu tài khoản "@${lec.accountUsername || lec.lecturerCode.toLowerCase()}" của ${lec.displayName} về mặc định "123"?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Reset mật khẩu",
          onPress: async () => {
            const res = await resetLecturerPassword(lec.id, "123");
            if (!res.success) {
              Alert.alert("Không thể reset", res.message);
              return;
            }
            Alert.alert("Thành công", res.message || `Đã đặt lại mật khẩu cho ${lec.displayName} về "123".`);
          },
        },
      ]
    );
  };

  const handleDelete = (lec) => {
    Alert.alert(
      "Xác nhận xóa giảng viên",
      `Bạn có chắc muốn xóa hồ sơ ${lec.displayName} (${lec.lecturerCode})? Các phân công lớp cố vấn / hướng dẫn sẽ được gỡ liên kết.`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            await deleteLecturer(lec.id, user?.id);
            loadLecturers();
          },
        },
      ]
    );
  };

  const filteredLecturers = lecturers.filter((lec) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      lec.fullName.toLowerCase().includes(q) ||
      lec.lecturerCode.toLowerCase().includes(q) ||
      (lec.title || "").toLowerCase().includes(q) ||
      (lec.email || "").toLowerCase().includes(q);
    const matchesDegree =
      degreeFilter === "all"
        ? true
        : degreeFilter === "cvht"
        ? lec.advisedClasses.length > 0
        : lec.degree === degreeFilter;
    return matchesSearch && matchesDegree;
  });

  return (
    <View className="flex-1 bg-slate-50">
      {/* Thanh tìm kiếm & Bộ lọc */}
      <View className="p-4 bg-white border-b border-slate-200">
        <View className="flex-row items-center bg-slate-100 rounded-2xl px-3.5 py-2.5">
          <Ionicons name="search" size={18} color="#64748b" />
          <TextInput
            placeholder="Tìm theo tên, mã GV, chức vụ..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            className="flex-1 ml-2 text-sm text-slate-800"
            placeholderTextColor="#94a3b8"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3">
          {[
            { key: "all", label: `Tất cả (${lecturers.length})` },
            { key: "TS.", label: "Tiến sĩ (TS.)" },
            { key: "ThS.", label: "Thạc sĩ (ThS.)" },
            { key: "cvht", label: "Đang làm CVHT" },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setDegreeFilter(tab.key)}
              className={`px-3.5 py-2 rounded-full mr-2 ${
                degreeFilter === tab.key ? "bg-blue-600" : "bg-slate-100"
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  degreeFilter === tab.key ? "text-white" : "text-slate-600"
                }`}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={filteredLecturers}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, paddingBottom: 96 }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Ionicons name="school-outline" size={40} color="#94a3b8" />
              <Text className="text-sm font-semibold text-slate-500 mt-2">
                Không tìm thấy giảng viên phù hợp
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
              {/* Thông tin chính */}
              <View className="flex-row items-center">
                <Image
                  source={{ uri: item.avatar }}
                  className="w-14 h-14 rounded-full bg-slate-200 mr-3.5 border border-slate-100"
                />
                <View className="flex-1">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-base font-bold text-slate-800 flex-1 pr-2" numberOfLines={1}>
                      {item.displayName}
                    </Text>
                    <View className="bg-blue-50 px-2 py-0.5 rounded-md">
                      <Text className="text-[11px] font-bold text-blue-700">
                        {item.lecturerCode}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-xs text-indigo-600 font-semibold mt-0.5">
                    {item.title}
                    {item.accountUsername ? ` • @${item.accountUsername}` : ""}
                  </Text>
                  <Text className="text-[11px] text-slate-500 mt-0.5">
                    Lớp cố vấn:{" "}
                    <Text className="font-semibold text-slate-700">
                      {item.advisedClasses.length > 0
                        ? item.advisedClasses.join(", ")
                        : "Chưa phân công"}
                    </Text>
                  </Text>
                </View>
              </View>

              {/* Khối lượng công tác (join từ các bảng) */}
              <View className="flex-row bg-slate-50 rounded-xl p-2.5 mt-3 justify-between">
                <View className="items-center flex-1">
                  <Text className="text-sm font-extrabold text-slate-800">
                    {item.teachingCount}
                  </Text>
                  <Text className="text-[10px] text-slate-500">Tiết/tuần</Text>
                </View>
                <View className="w-[1px] bg-slate-200" />
                <View className="items-center flex-1">
                  <Text className="text-sm font-extrabold text-blue-600">
                    {item.thesisCount}
                  </Text>
                  <Text className="text-[10px] text-slate-500">KLTN</Text>
                </View>
                <View className="w-[1px] bg-slate-200" />
                <View className="items-center flex-1">
                  <Text className="text-sm font-extrabold text-indigo-600">
                    {item.internshipCount}
                  </Text>
                  <Text className="text-[10px] text-slate-500">OJT</Text>
                </View>
                <View className="w-[1px] bg-slate-200" />
                <View className="items-center flex-1">
                  <Text className="text-sm font-extrabold text-emerald-600">
                    {item.researchCount}
                  </Text>
                  <Text className="text-[10px] text-slate-500">NCKH</Text>
                </View>
              </View>

              {/* Nút Liên hệ + Sửa / Xóa (theo quyền lecturer.manage) */}
              <View className="flex-row mt-3 pt-3 border-t border-slate-100">
                <TouchableOpacity
                  onPress={() => item.phone && Linking.openURL(`tel:${item.phone}`)}
                  className="flex-1 flex-row items-center justify-center bg-slate-100 py-2.5 rounded-xl mr-2"
                >
                  <Ionicons name="call-outline" size={15} color="#334155" />
                  <Text className="text-xs font-bold text-slate-700 ml-1">Gọi</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => item.email && Linking.openURL(`mailto:${item.email}`)}
                  className="flex-1 flex-row items-center justify-center bg-slate-100 py-2.5 rounded-xl"
                >
                  <Ionicons name="mail-outline" size={15} color="#334155" />
                  <Text className="text-xs font-bold text-slate-700 ml-1">Email</Text>
                </TouchableOpacity>

                {canResetLecturerPassword && (
                  <TouchableOpacity
                    onPress={() => handleResetLecturerPwd(item)}
                    className="ml-2 px-3 py-2.5 rounded-xl bg-amber-50 border border-amber-200 items-center justify-center"
                  >
                    <Ionicons name="key-outline" size={16} color="#b45309" />
                  </TouchableOpacity>
                )}

                {canEdit && (
                  <TouchableOpacity
                    onPress={() => openEditModal(item)}
                    className="ml-2 px-3.5 py-2.5 rounded-xl bg-blue-50 border border-blue-200 items-center justify-center"
                  >
                    <Ionicons name="create-outline" size={16} color="#2563eb" />
                  </TouchableOpacity>
                )}

                {canDelete && (
                  <TouchableOpacity
                    onPress={() => handleDelete(item)}
                    className="ml-2 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 items-center justify-center"
                  >
                    <Ionicons name="trash-outline" size={16} color="#e11d48" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        />
      )}

      {/* Nút FAB Thêm Giảng viên (chỉ hiện khi có quyền lecturer.create) */}
      {canCreate && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={openCreateModal}
          className="absolute bottom-6 right-5 bg-blue-600 px-4 py-3.5 rounded-full flex-row items-center shadow-lg shadow-blue-500/40"
        >
          <Ionicons name="add" size={22} color="#ffffff" />
          <Text className="text-white font-bold text-xs ml-1">Thêm GV</Text>
        </TouchableOpacity>
      )}

      {/* Modal Thêm / Sửa Giảng viên */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1 bg-black/45 justify-end"
        >
          <View className="bg-white rounded-t-3xl p-5 max-h-[85%]">
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text className="text-base font-extrabold text-slate-800 mb-3">
                {editingLecturer ? "Chỉnh sửa hồ sơ Giảng viên" : "Thêm Giảng viên Khoa"}
              </Text>

              <Text className="text-xs font-semibold text-slate-600 mb-1">
                Mã giảng viên <Text className="text-rose-500">*</Text>
              </Text>
              <TextInput
                value={form.lecturerCode}
                onChangeText={(t) => setForm((p) => ({ ...p, lecturerCode: t }))}
                editable={!editingLecturer}
                placeholder="VD: GV005"
                autoCapitalize="characters"
                className={`border rounded-xl px-3 py-2.5 text-sm mb-3 ${
                  editingLecturer
                    ? "bg-slate-100 border-slate-100 text-slate-500"
                    : "bg-white border-slate-200"
                }`}
              />

              <Text className="text-xs font-semibold text-slate-600 mb-1.5">Học vị</Text>
              <View className="flex-row flex-wrap mb-3">
                {DEGREE_OPTIONS.map((deg) => (
                  <TouchableOpacity
                    key={deg}
                    onPress={() => setForm((p) => ({ ...p, degree: deg }))}
                    className={`px-3 py-2 rounded-xl mr-2 mb-1.5 border ${
                      form.degree === deg
                        ? "bg-blue-50 border-blue-600"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        form.degree === deg ? "text-blue-700" : "text-slate-600"
                      }`}
                    >
                      {deg}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text className="text-xs font-semibold text-slate-600 mb-1">
                Họ và tên <Text className="text-rose-500">*</Text>
              </Text>
              <TextInput
                value={form.fullName}
                onChangeText={(t) => setForm((p) => ({ ...p, fullName: t }))}
                placeholder="VD: Phạm Minh Đức"
                className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white mb-3"
              />

              <Text className="text-xs font-semibold text-slate-600 mb-1.5">Chức vụ</Text>
              <View className="flex-row flex-wrap mb-3">
                {TITLE_OPTIONS.map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setForm((p) => ({ ...p, title: t }))}
                    className={`px-3 py-2 rounded-xl mr-2 mb-1.5 border ${
                      form.title === t
                        ? "bg-indigo-50 border-indigo-600"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        form.title === t ? "text-indigo-700" : "text-slate-600"
                      }`}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text className="text-xs font-semibold text-slate-600 mb-1">Email</Text>
              <TextInput
                value={form.email}
                onChangeText={(t) => setForm((p) => ({ ...p, email: t }))}
                placeholder="VD: duc.pm@university.edu.vn"
                keyboardType="email-address"
                autoCapitalize="none"
                className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white mb-3"
              />

              <Text className="text-xs font-semibold text-slate-600 mb-1">Số điện thoại</Text>
              <TextInput
                value={form.phone}
                onChangeText={(t) => setForm((p) => ({ ...p, phone: t }))}
                placeholder="VD: 0903555666"
                keyboardType="phone-pad"
                className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white mb-4"
              />

              <View className="flex-row">
                <TouchableOpacity
                  onPress={() => setModalVisible(false)}
                  className="flex-1 bg-slate-100 py-3.5 rounded-xl items-center mr-2"
                >
                  <Text className="text-xs font-bold text-slate-600">Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSave}
                  className="flex-1 bg-blue-600 py-3.5 rounded-xl items-center"
                >
                  <Text className="text-xs font-bold text-white">
                    {editingLecturer ? "Lưu thay đổi" : "Thêm giảng viên"}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
