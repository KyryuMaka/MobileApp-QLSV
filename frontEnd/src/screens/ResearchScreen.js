import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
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
  fetchResearch,
  fetchStudents,
  fetchLecturers,
  createResearch,
  updateResearch,
  deleteResearch,
  updateResearchStatus,
  hasPermission,
} from "../services/api";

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

export default function ResearchScreen({ navigation }) {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const canEdit = !isStudent && hasPermission(user?.role, "grade.edit");
  const [research, setResearch] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyMine, setOnlyMine] = useState(user?.role === "lecturer");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal Cập nhật trạng thái / giải thưởng
  const [reviewingItem, setReviewingItem] = useState(null);
  const [editStatus, setEditStatus] = useState("reviewing");
  const [editAward, setEditAward] = useState("");

  // Modal Thêm / Sửa đề tài NCKH
  const [formVisible, setFormVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [students, setStudents] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [title, setTitle] = useState("");
  const [leadStudentId, setLeadStudentId] = useState("");
  const [mentorId, setMentorId] = useState("");

  const loadResearch = async () => {
    setLoading(true);
    try {
      const params = isStudent
        ? { studentId: user?.studentId || "stu1" }
        : onlyMine && user?.lecturerId
        ? { mentorId: user.lecturerId }
        : {};
      const data = await fetchResearch(params);
      setResearch(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", loadResearch);
    loadResearch();
    return unsubscribe;
  }, [navigation, onlyMine, user?.lecturerId, user?.studentId, isStudent]);

  const openFormModal = async (item = null) => {
    const [stus, lecs] = await Promise.all([fetchStudents(), fetchLecturers()]);
    setStudents(stus);
    setLecturers(lecs);
    setEditingItem(item);
    setLeadStudentId(item?.leadStudentId || stus[0]?.id || "");
    setMentorId(item?.mentorId || user?.lecturerId || lecs[0]?.id || "");
    setTitle(item?.title || "");
    setFormVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !leadStudentId || !mentorId) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập tên đề tài, sinh viên chủ nhiệm và GVHD.");
      return;
    }
    if (editingItem) {
      await updateResearch(editingItem.id, { leadStudentId, mentorId, title });
    } else {
      await createResearch({ leadStudentId, mentorId, title });
    }
    setFormVisible(false);
    loadResearch();
  };

  const handleDelete = (item) => {
    Alert.alert("Xác nhận xóa NCKH", `Xóa đề tài "${item.title}"?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          await deleteResearch(item.id);
          loadResearch();
        },
      },
    ]);
  };

  const handleSaveUpdate = async () => {
    await updateResearchStatus(reviewingItem.id, {
      status: editStatus,
      award: editAward,
    });
    setReviewingItem(null);
    loadResearch();
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = research.filter((r) => {
    const matchStatus = statusFilter === "all" ? true : r.status === statusFilter;
    const matchSearch =
      !q ||
      r.title.toLowerCase().includes(q) ||
      (r.leadStudent || "").toLowerCase().includes(q) ||
      (r.studentCode || "").toLowerCase().includes(q) ||
      (r.mentor || "").toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <View className="flex-1 bg-slate-50">
      <View className="p-3 bg-white border-b border-slate-200">
        {!isStudent && (
          <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#f1f5f9", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10 }}>
            <Ionicons name="search" size={16} color="#64748b" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Tìm đề tài, SV chủ nhiệm, GVHD..."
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

        {user?.role === "lecturer" && (
          <View className="flex-row mb-2">
            {[
              { key: true, label: "Đề tài tôi hướng dẫn" },
              { key: false, label: "Toàn khoa" },
            ].map((tab) => {
              const active = onlyMine === tab.key;
              return (
                <TouchableOpacity
                  key={String(tab.key)}
                  onPress={() => setOnlyMine(tab.key)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 9999,
                    marginRight: 8,
                    backgroundColor: active ? "#4f46e5" : "#f1f5f9",
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { key: "all", label: "Tất cả" },
            { key: "reviewing", label: "Đang xét duyệt" },
            { key: "approved", label: "Đã nghiệm thu" },
            { key: "finished", label: "Đã hoàn thành" },
          ].map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setStatusFilter(tab.key)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 9999,
                  marginRight: 8,
                  backgroundColor: active ? "#0891b2" : "#f1f5f9",
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 12, paddingBottom: 96 }}
          ListEmptyComponent={
            <View className="items-center py-14">
              <Text className="text-xs text-slate-400">
                {isStudent ? "Bạn chưa tham gia đề tài NCKH nào." : "Không có đề tài NCKH phù hợp."}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const badge = getResearchStatusBadge(item.status);
            return (
              <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
                <View className="flex-row items-start justify-between">
                  <Text className="text-sm font-bold text-slate-800 flex-1 pr-2">
                    {item.title}
                  </Text>
                  <View className={`px-2 py-0.5 rounded-full ${badge.bg}`}>
                    <Text className={`text-[10px] font-bold ${badge.text}`}>{badge.label}</Text>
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

                {canEdit && (
                  <View style={{ flexDirection: "row", marginTop: 12 }}>
                    <TouchableOpacity
                      onPress={() => {
                        setReviewingItem(item);
                        setEditStatus(item.status);
                        setEditAward(item.award || "");
                      }}
                      style={{
                        flex: 1,
                        backgroundColor: "#ecfeff",
                        borderWidth: 1,
                        borderColor: "#a5f3fc",
                        paddingVertical: 8,
                        borderRadius: 12,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: 6,
                      }}
                    >
                      <Ionicons name="checkmark-done-outline" size={14} color="#0891b2" />
                      <Text style={{ fontSize: 12, fontWeight: "700", color: "#155e75", marginLeft: 4 }}>
                        Nghiệm thu / Giải
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => openFormModal(item)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 12,
                        backgroundColor: "#f1f5f9",
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: 6,
                      }}
                    >
                      <Ionicons name="create-outline" size={15} color="#334155" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDelete(item)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 12,
                        backgroundColor: "#fff1f2",
                        borderWidth: 1,
                        borderColor: "#fecdd3",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Ionicons name="trash-outline" size={15} color="#e11d48" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}

      {canEdit && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => openFormModal(null)}
          style={{
            position: "absolute",
            bottom: 24,
            right: 20,
            backgroundColor: "#0891b2",
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderRadius: 9999,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Ionicons name="add" size={20} color="#ffffff" />
          <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 4 }}>
            Thêm NCKH
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal Cập nhật trạng thái & Giải thưởng */}
      <Modal
        visible={Boolean(reviewingItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewingItem(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 20 }}
        >
          <View style={{ backgroundColor: "#ffffff", borderRadius: 24, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
              Cập Nhật Nghiệm Thu NCKH
            </Text>

            <View style={{ flexDirection: "row", marginBottom: 12 }}>
              {[
                { key: "reviewing", label: "Xét duyệt" },
                { key: "approved", label: "Nghiệm thu" },
                { key: "finished", label: "Hoàn thành" },
              ].map((st) => {
                const active = editStatus === st.key;
                return (
                  <TouchableOpacity
                    key={st.key}
                    onPress={() => setEditStatus(st.key)}
                    style={{
                      flex: 1,
                      paddingVertical: 9,
                      borderRadius: 10,
                      marginRight: st.key === "finished" ? 0 : 6,
                      alignItems: "center",
                      backgroundColor: active ? "#0891b2" : "#f1f5f9",
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                      {st.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Kết quả / Giải thưởng
            </Text>
            <TextInput
              value={editAward}
              onChangeText={setEditAward}
              placeholder="VD: Giải Nhất NCKH Cấp Khoa 2026"
              style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 16 }}
            />

            <View style={{ flexDirection: "row" }}>
              <TouchableOpacity
                onPress={() => setReviewingItem(null)}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
              >
                <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveUpdate}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#0891b2", alignItems: "center" }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>Lưu cập nhật</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Thêm / Sửa Đề tài NCKH */}
      <Modal
        visible={formVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFormVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "82%" }}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
                {editingItem ? "Chỉnh Sửa Đề Tài NCKH" : "Đăng Ký Đề Tài NCKH Mới"}
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Tên đề tài *</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="VD: Nghiên cứu ứng dụng Computer Vision..."
                style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 12 }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Sinh viên chủ nhiệm</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {students.map((s) => {
                  const active = leadStudentId === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setLeadStudentId(s.id)}
                      style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#0891b2" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {s.studentCode} - {s.fullName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>GV Hướng dẫn</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 16 }}>
                {lecturers.map((l) => {
                  const active = mentorId === l.id;
                  return (
                    <TouchableOpacity
                      key={l.id}
                      onPress={() => setMentorId(l.id)}
                      style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#2563eb" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {l.displayName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity
                  onPress={() => setFormVisible(false)}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
                >
                  <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSave}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#0891b2", alignItems: "center" }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>
                    {editingItem ? "Lưu thay đổi" : "Lưu đề tài"}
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
