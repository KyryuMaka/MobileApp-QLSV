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
  fetchTheses,
  fetchStudents,
  fetchLecturers,
  createThesis,
  updateThesis,
  deleteThesis,
  gradeThesis,
  hasPermission,
} from "../services/api";

export default function ThesisScreen({ navigation }) {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const canEdit = !isStudent && hasPermission(user?.role, "grade.edit");
  const [theses, setTheses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [onlyMine, setOnlyMine] = useState(user?.role === "lecturer");

  // Modal Chấm điểm
  const [gradingItem, setGradingItem] = useState(null);
  const [scoreInput, setScoreInput] = useState("");

  // Modal Thêm / Sửa đề tài
  const [formVisible, setFormVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [students, setStudents] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [title, setTitle] = useState("");
  const [studentId, setStudentId] = useState("");
  const [mentorId, setMentorId] = useState("");
  const [councilRoom, setCouncilRoom] = useState("A3-204");
  const [defenseDate, setDefenseDate] = useState("2026-12-28");

  const loadTheses = async () => {
    setLoading(true);
    try {
      const params = isStudent
        ? { studentId: user?.studentId || "stu1" }
        : onlyMine && user?.lecturerId
        ? { mentorId: user.lecturerId }
        : {};
      const data = await fetchTheses(params);
      setTheses(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", loadTheses);
    loadTheses();
    return unsubscribe;
  }, [navigation, onlyMine, user?.lecturerId, user?.studentId, isStudent]);

  const openFormModal = async (item = null) => {
    const [stus, lecs] = await Promise.all([fetchStudents(), fetchLecturers()]);
    setStudents(stus);
    setLecturers(lecs);
    setEditingItem(item);
    setStudentId(item?.studentId || stus[0]?.id || "");
    setMentorId(item?.mentorId || user?.lecturerId || lecs[0]?.id || "");
    setTitle(item?.title || "");
    setCouncilRoom(item?.councilRoom || "A3-204");
    setDefenseDate(item?.defenseDate || "2026-12-28");
    setFormVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !studentId || !mentorId) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập tên đề tài, chọn sinh viên và GVHD.");
      return;
    }
    if (editingItem) {
      await updateThesis(editingItem.id, {
        studentId,
        mentorId,
        title,
        councilRoom,
        defenseDate,
      });
    } else {
      await createThesis({ studentId, mentorId, title, councilRoom, defenseDate });
    }
    setFormVisible(false);
    loadTheses();
  };

  const handleDelete = (item) => {
    Alert.alert("Xác nhận xóa đề tài", `Xóa đề tài KLTN của ${item.studentName}?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          await deleteThesis(item.id);
          loadTheses();
        },
      },
    ]);
  };

  const handleSaveScore = async () => {
    const num = Number(scoreInput);
    if (scoreInput.trim() === "" || Number.isNaN(num) || num < 0 || num > 10) {
      Alert.alert("Lỗi", "Điểm hội đồng phải nằm trong khoảng 0 đến 10.");
      return;
    }
    await gradeThesis(gradingItem.id, num);
    setGradingItem(null);
    loadTheses();
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredTheses = theses.filter((t) => {
    const matchStatus = filter === "all" ? true : t.status === filter;
    const matchSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      (t.studentName || "").toLowerCase().includes(q) ||
      (t.studentCode || "").toLowerCase().includes(q) ||
      (t.mentor || "").toLowerCase().includes(q);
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
              placeholder="Tìm tên đề tài, SV, MSSV hoặc GVHD..."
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

        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-sm font-bold text-slate-800">
            {isStudent ? "Đề tài Khóa luận của tôi" : "Hội đồng & Đề tài Tốt nghiệp"}
          </Text>
          {user?.role === "lecturer" && (
            <TouchableOpacity
              onPress={() => setOnlyMine((prev) => !prev)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 8,
                borderWidth: 1,
                backgroundColor: onlyMine ? "#eef2ff" : "#f8fafc",
                borderColor: onlyMine ? "#6366f1" : "#e2e8f0",
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: onlyMine ? "#4338ca" : "#475569" }}>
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
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setFilter(tab.key)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 9999,
                  marginRight: 8,
                  backgroundColor: active ? "#2563eb" : "#f1f5f9",
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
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
          contentContainerStyle={{ padding: 12, paddingBottom: 96 }}
          ListEmptyComponent={
            <View className="items-center py-14">
              <Text className="text-xs text-slate-400">
                {isStudent ? "Bạn chưa đăng ký đề tài khóa luận nào." : "Không có đề tài phù hợp."}
              </Text>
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

              {canEdit && (
                <View style={{ flexDirection: "row", marginTop: 12 }}>
                  <TouchableOpacity
                    onPress={() => {
                      setGradingItem(item);
                      setScoreInput(item.score != null ? String(item.score) : "");
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: "#eff6ff",
                      borderWidth: 1,
                      borderColor: "#bfdbfe",
                      paddingVertical: 8,
                      borderRadius: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 6,
                    }}
                  >
                    <Ionicons name="ribbon-outline" size={14} color="#2563eb" />
                    <Text style={{ fontSize: 12, fontWeight: "700", color: "#1d4ed8", marginLeft: 4 }}>
                      {item.score != null ? "Sửa điểm" : "Chấm điểm"}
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
          )}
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
            backgroundColor: "#2563eb",
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderRadius: 9999,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Ionicons name="add" size={20} color="#ffffff" />
          <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 4 }}>
            Thêm đề tài
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal Chấm điểm KLTN */}
      <Modal
        visible={Boolean(gradingItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setGradingItem(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 20 }}
        >
          <View style={{ backgroundColor: "#ffffff", borderRadius: 24, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 4 }}>
              Chấm Điểm Hội Đồng KLTN
            </Text>
            <Text style={{ fontSize: 12, color: "#64748b", marginBottom: 14 }}>
              {gradingItem?.studentName} — {gradingItem?.title}
            </Text>
            <TextInput
              value={scoreInput}
              onChangeText={setScoreInput}
              keyboardType="decimal-pad"
              placeholder="Nhập điểm hệ 10 (VD: 9.0)"
              style={{
                borderWidth: 1,
                borderColor: "#cbd5e1",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 15,
                marginBottom: 16,
              }}
            />
            <View style={{ flexDirection: "row" }}>
              <TouchableOpacity
                onPress={() => setGradingItem(null)}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
              >
                <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveScore}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#059669", alignItems: "center" }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>Lưu & Đã bảo vệ</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Thêm / Sửa Đề tài KLTN */}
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
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "85%" }}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
                {editingItem ? "Chỉnh Sửa Đề Tài Khóa Luận" : "Đăng Ký Đề Tài Khóa Luận Mới"}
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Tên đề tài *
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="VD: Xây dựng ứng dụng hỗ trợ học tập bằng AI..."
                style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 12 }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Sinh viên thực hiện
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {students.map((s) => {
                  const active = studentId === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setStudentId(s.id)}
                      style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#2563eb" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {s.studentCode} - {s.fullName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Giảng viên hướng dẫn
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {lecturers.map((l) => {
                  const active = mentorId === l.id;
                  return (
                    <TouchableOpacity
                      key={l.id}
                      onPress={() => setMentorId(l.id)}
                      style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#4f46e5" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {l.displayName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={{ flexDirection: "row", marginBottom: 16 }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Phòng hội đồng</Text>
                  <TextInput value={councilRoom} onChangeText={setCouncilRoom} style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Ngày bảo vệ</Text>
                  <TextInput value={defenseDate} onChangeText={setDefenseDate} placeholder="2026-12-28" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
                </View>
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
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#2563eb", alignItems: "center" }}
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
