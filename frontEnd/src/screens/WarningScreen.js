import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import TextInput from "../components/AppTextInput";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import {
  fetchWarnings,
  fetchSemesters,
  markWarningNotified,
  createWarning,
  updateWarning,
  deleteWarning,
  scanLowGpaWarnings,
  fetchStudents,
  hasPermission,
} from "../services/api";

export default function WarningScreen({ navigation }) {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const canNotify = !isStudent && hasPermission(user?.role, "warning.notify");

  const [semesters, setSemesters] = useState([]);
  const [selectedSemesterId, setSelectedSemesterId] = useState("all");
  const [warnings, setWarnings] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [onlyAdvised, setOnlyAdvised] = useState(user?.role === "lecturer");
  const [loading, setLoading] = useState(true);

  // Modal thêm / sửa cảnh báo
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [warningLevel, setWarningLevel] = useState(1);
  const [reason, setReason] = useState("");

  const loadWarnings = async () => {
    try {
      const params = {
        semesterId: selectedSemesterId,
        ...(isStudent
          ? { studentId: user?.studentId || "stu1" }
          : onlyAdvised && user?.lecturerId
          ? { advisorId: user.lecturerId }
          : {}),
      };
      const [sems, data] = await Promise.all([fetchSemesters(), fetchWarnings(params)]);
      setSemesters(sems);
      setWarnings(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", loadWarnings);
    loadWarnings();
    return unsubscribe;
  }, [navigation, onlyAdvised, user?.lecturerId, user?.studentId, isStudent, selectedSemesterId]);

  const handleNotify = (warning) => {
    Alert.alert(
      "Gửi thông báo",
      `Gửi giấy báo cảnh báo học vụ mức ${warning.warningLevel} về cho sinh viên ${warning.fullName}?`,
      [
        { text: "Hủy" },
        {
          text: "Gửi thông báo",
          onPress: async () => {
            await markWarningNotified(warning.id, user?.id);
            loadWarnings();
          },
        },
      ]
    );
  };

  const handleScanGpa = async () => {
    const res = await scanLowGpaWarnings(
      selectedSemesterId !== "all" ? selectedSemesterId : null
    );
    if (res.added > 0) {
      Alert.alert(
        "Rà soát hoàn tất",
        `Đã phát hiện và thêm ${res.added} sinh viên có GPA < 2.0 vào danh sách cảnh báo.`
      );
      loadWarnings();
    } else {
      Alert.alert("Rà soát hoàn tất", "Không có thêm sinh viên mới nào có GPA dưới ngưỡng 2.0.");
    }
  };

  const openFormModal = async (item = null) => {
    const stus = await fetchStudents();
    setStudents(stus);
    setEditingItem(item);
    setSelectedStudentId(item?.studentId || stus[0]?.id || "");
    setWarningLevel(item?.warningLevel || 1);
    setReason(item?.reason || "");
    setModalVisible(true);
  };

  const handleSaveWarning = async () => {
    if (!selectedStudentId || !reason.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng chọn sinh viên và nhập lý do cảnh báo.");
      return;
    }
    if (editingItem) {
      await updateWarning(editingItem.id, { warningLevel, reason });
    } else {
      await createWarning({
        studentId: selectedStudentId,
        semesterId: selectedSemesterId !== "all" ? selectedSemesterId : null,
        warningLevel,
        reason,
      });
    }
    setModalVisible(false);
    loadWarnings();
  };

  const handleDeleteWarning = (item) => {
    Alert.alert("Gỡ cảnh báo học vụ", `Xóa cảnh báo mức ${item.warningLevel} của ${item.fullName}?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Gỡ cảnh báo",
        style: "destructive",
        onPress: async () => {
          await deleteWarning(item.id);
          loadWarnings();
        },
      },
    ]);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredWarnings = warnings.filter((w) => {
    const matchLevel = levelFilter === "all" ? true : Number(w.warningLevel) === Number(levelFilter);
    const matchSearch =
      !q ||
      (w.fullName || "").toLowerCase().includes(q) ||
      (w.studentCode || "").toLowerCase().includes(q) ||
      (w.className || "").toLowerCase().includes(q) ||
      (w.reason || "").toLowerCase().includes(q);
    return matchLevel && matchSearch;
  });

  if (loading) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <View className="bg-amber-50 p-4 border-b border-amber-200 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 pr-2">
          <Ionicons name="warning-outline" size={24} color="#d97706" />
          <View className="ml-3 flex-1">
            <Text className="text-xs font-bold text-amber-900">
              {isStudent ? "TÌNH TRẠNG CẢNH BÁO HỌC VỤ CÁ NHÂN" : "DANH SÁCH XÉT CẢNH BÁO HỌC VỤ"}
            </Text>
            <Text className="text-[11px] text-amber-700 mt-0.5">
              Rà soát GPA & nợ tín chỉ trước học kỳ mới.
            </Text>
          </View>
        </View>
        {canNotify && (
          <TouchableOpacity
            onPress={handleScanGpa}
            style={{
              backgroundColor: "#d97706",
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#ffffff" }}>
              Rà soát GPA
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Tìm kiếm, lọc học kỳ, mức cảnh báo & phạm vi CVHT */}
      <View
        style={{
          backgroundColor: "#ffffff",
          padding: 12,
          borderBottomWidth: 1,
          borderBottomColor: "#e2e8f0",
        }}
      >
        {!isStudent && (
          <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#f1f5f9", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 8 }}>
            <Ionicons name="search" size={16} color="#64748b" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Tìm SV, MSSV, lớp hoặc lý do..."
              placeholderTextColor="#94a3b8"
              style={{ flex: 1, marginLeft: 8, fontSize: 13, color: "#0f172a" }}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <Ionicons name="close-circle" size={16} color="#94a3b8" />
              </TouchableOpacity>
            )}
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          {[{ id: "all", code: "Tất cả học kỳ" }, ...semesters].map((sem) => {
            const active = selectedSemesterId === sem.id;
            return (
              <TouchableOpacity
                key={sem.id}
                onPress={() => setSelectedSemesterId(sem.id)}
                style={{
                  paddingHorizontal: 11,
                  paddingVertical: 5,
                  borderRadius: 10,
                  marginRight: 6,
                  backgroundColor: active ? "#0f172a" : "#f1f5f9",
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                  {sem.code}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {user?.role === "lecturer" && (
          <View style={{ flexDirection: "row", marginBottom: 8 }}>
            {[
              { key: true, label: "Lớp tôi cố vấn" },
              { key: false, label: "Toàn Khoa" },
            ].map((sc) => {
              const active = onlyAdvised === sc.key;
              return (
                <TouchableOpacity
                  key={String(sc.key)}
                  onPress={() => setOnlyAdvised(sc.key)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 9999,
                    marginRight: 8,
                    backgroundColor: active ? "#4f46e5" : "#f1f5f9",
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                    {sc.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={{ flexDirection: "row" }}>
          {[
            { key: "all", label: "Tất cả" },
            { key: 1, label: "Mức 1" },
            { key: 2, label: "Mức 2" },
            { key: 3, label: "Mức 3" },
          ].map((lv) => {
            const active = levelFilter === lv.key;
            return (
              <TouchableOpacity
                key={String(lv.key)}
                onPress={() => setLevelFilter(lv.key)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 9999,
                  marginRight: 8,
                  backgroundColor: active ? "#e11d48" : "#f1f5f9",
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                  {lv.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <FlatList
        data={filteredWarnings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 12, paddingBottom: 96 }}
        ListEmptyComponent={
          <View className="items-center py-14">
            <Ionicons name="checkmark-circle-outline" size={38} color="#10b981" />
            <Text className="text-xs text-slate-500 mt-2">
              {isStudent
                ? "Tuyệt vời! Bạn hiện không có cảnh báo học vụ nào."
                : "Không có sinh viên bị cảnh báo."}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-2xl mb-3 border border-red-100 shadow-sm">
            <View className="flex-row justify-between items-center mb-2">
              <View className="flex-1 pr-2">
                <Text className="text-base font-bold text-slate-800">{item.fullName}</Text>
                <Text className="text-xs text-slate-400">
                  {item.studentCode} • Lớp: {item.className} {item.semesterCode ? `• ${item.semesterCode}` : ""}
                </Text>
              </View>
              <View className="bg-rose-100 px-2.5 py-1 rounded-full">
                <Text className="text-xs font-bold text-rose-700">
                  Mức {item.warningLevel}
                </Text>
              </View>
            </View>

            <View className="bg-slate-50 p-3 rounded-xl my-2">
              <Text className="text-xs text-slate-600">
                <Text className="font-semibold text-slate-700">Lý do: </Text>
                {item.reason}
              </Text>
              <View className="flex-row justify-between mt-2 pt-2 border-t border-slate-200">
                <Text className="text-xs text-slate-500">
                  GPA tích lũy:{" "}
                  <Text className="font-bold text-rose-600">{item.cumulativeGpa}</Text>
                </Text>
                <Text className="text-xs text-slate-500">
                  Số tín chỉ nợ:{" "}
                  <Text className="font-bold text-rose-600">{item.debtCredits} TC</Text>
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}>
              <View style={{ flex: 1 }}>
                {item.notifiedAt ? (
                  <View className="bg-emerald-50 border border-emerald-200 py-2.5 rounded-xl items-center flex-row justify-center">
                    <Ionicons name="checkmark-circle-outline" size={16} color="#059669" />
                    <Text className="text-emerald-700 font-semibold text-xs ml-1.5">
                      Đã gửi TB ({item.notifiedAt})
                    </Text>
                  </View>
                ) : canNotify ? (
                  <TouchableOpacity
                    onPress={() => handleNotify(item)}
                    className="bg-rose-50 border border-rose-200 py-2.5 rounded-xl items-center flex-row justify-center"
                  >
                    <Ionicons name="mail-unread-outline" size={16} color="#e11d48" />
                    <Text className="text-rose-600 font-semibold text-xs ml-1.5">
                      Gửi thông báo
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {canNotify && (
                <>
                  <TouchableOpacity
                    onPress={() => openFormModal(item)}
                    style={{ marginLeft: 6, paddingHorizontal: 11, paddingVertical: 10, borderRadius: 12, backgroundColor: "#f1f5f9" }}
                  >
                    <Ionicons name="create-outline" size={15} color="#334155" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDeleteWarning(item)}
                    style={{ marginLeft: 6, paddingHorizontal: 11, paddingVertical: 10, borderRadius: 12, backgroundColor: "#fff1f2", borderWidth: 1, borderColor: "#fecdd3" }}
                  >
                    <Ionicons name="trash-outline" size={15} color="#e11d48" />
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        )}
      />

      {canNotify && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => openFormModal(null)}
          style={{
            position: "absolute",
            bottom: 24,
            right: 20,
            backgroundColor: "#e11d48",
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderRadius: 9999,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Ionicons name="add" size={18} color="#ffffff" />
          <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 4 }}>
            Thêm cảnh báo
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal thêm / sửa cảnh báo */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "82%" }}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
                {editingItem ? "Chỉnh Sửa Cảnh Báo Học Vụ" : "Lập Cảnh Báo Học Vụ Mới"}
              </Text>

              {!editingItem && (
                <>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                    Chọn sinh viên
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                    {students.map((s) => {
                      const active = selectedStudentId === s.id;
                      return (
                        <TouchableOpacity
                          key={s.id}
                          onPress={() => setSelectedStudentId(s.id)}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 7,
                            borderRadius: 10,
                            marginRight: 6,
                            marginBottom: 6,
                            backgroundColor: active ? "#e11d48" : "#f1f5f9",
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                            {s.studentCode} - {s.fullName}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Mức cảnh báo
              </Text>
              <View style={{ flexDirection: "row", marginBottom: 12 }}>
                {[1, 2, 3].map((lv) => {
                  const active = warningLevel === lv;
                  return (
                    <TouchableOpacity
                      key={lv}
                      onPress={() => setWarningLevel(lv)}
                      style={{
                        flex: 1,
                        paddingVertical: 9,
                        borderRadius: 10,
                        marginRight: lv < 3 ? 8 : 0,
                        alignItems: "center",
                        backgroundColor: active ? "#e11d48" : "#f1f5f9",
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                        Mức {lv}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Lý do cảnh báo
              </Text>
              <TextInput
                value={reason}
                onChangeText={setReason}
                placeholder="VD: GPA dưới 1.5, vắng học vượt quá quy định..."
                multiline
                numberOfLines={3}
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  padding: 12,
                  fontSize: 14,
                  marginBottom: 16,
                }}
              />

              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity
                  onPress={() => setModalVisible(false)}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
                >
                  <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSaveWarning}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#e11d48", alignItems: "center" }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>
                    {editingItem ? "Lưu thay đổi" : "Lưu cảnh báo"}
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
