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
  fetchInternships,
  fetchStudents,
  fetchLecturers,
  createInternship,
  updateInternship,
  deleteInternship,
  updateInternshipScores,
  hasPermission,
} from "../services/api";

export default function InternshipScreen({ navigation }) {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const canEdit = !isStudent && hasPermission(user?.role, "grade.edit");
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyMine, setOnlyMine] = useState(user?.role === "lecturer");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal chấm điểm OJT
  const [scoringItem, setScoringItem] = useState(null);
  const [midtermInput, setMidtermInput] = useState("");
  const [finalInput, setFinalInput] = useState("");

  // Modal thêm / sửa SV thực tập
  const [formVisible, setFormVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [students, setStudents] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [supervisorId, setSupervisorId] = useState("");
  const [company, setCompany] = useState("");
  const [position, setPosition] = useState("");
  const [companyMentor, setCompanyMentor] = useState("");

  const loadInternships = async () => {
    setLoading(true);
    try {
      const params = isStudent
        ? { studentId: user?.studentId || "stu1" }
        : onlyMine && user?.lecturerId
        ? { supervisorId: user.lecturerId }
        : {};
      const data = await fetchInternships(params);
      setInternships(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", loadInternships);
    loadInternships();
    return unsubscribe;
  }, [navigation, onlyMine, user?.lecturerId, user?.studentId, isStudent]);

  const openFormModal = async (item = null) => {
    const [stus, lecs] = await Promise.all([fetchStudents(), fetchLecturers()]);
    setStudents(stus);
    setLecturers(lecs);
    setEditingItem(item);
    setStudentId(item?.studentId || stus[0]?.id || "");
    setSupervisorId(item?.supervisorId || user?.lecturerId || lecs[0]?.id || "");
    setCompany(item?.company || "");
    setPosition(item?.position || "");
    setCompanyMentor(item?.companyMentor || "");
    setFormVisible(true);
  };

  const handleSave = async () => {
    if (!studentId || !company.trim() || !position.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng chọn sinh viên, nhập tên doanh nghiệp và vị trí thực tập.");
      return;
    }
    const payload = { studentId, supervisorId, company, position, companyMentor };
    if (editingItem) {
      await updateInternship(editingItem.id, payload);
    } else {
      await createInternship(payload);
    }
    setFormVisible(false);
    loadInternships();
  };

  const handleDelete = (item) => {
    Alert.alert("Xác nhận xóa OJT", `Xóa hồ sơ thực tập của ${item.studentName} tại ${item.company}?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          await deleteInternship(item.id);
          loadInternships();
        },
      },
    ]);
  };

  const handleSaveScores = async () => {
    await updateInternshipScores(scoringItem.id, {
      midtermScore: midtermInput,
      finalScore: finalInput,
    });
    setScoringItem(null);
    loadInternships();
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = internships.filter((i) => {
    const matchStatus = statusFilter === "all" ? true : i.status === statusFilter;
    const matchSearch =
      !q ||
      (i.studentName || "").toLowerCase().includes(q) ||
      (i.studentCode || "").toLowerCase().includes(q) ||
      (i.company || "").toLowerCase().includes(q) ||
      (i.position || "").toLowerCase().includes(q);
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
              placeholder="Tìm SV, MSSV, doanh nghiệp, vị trí..."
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
              { key: true, label: "SV tôi phụ trách" },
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

        <View className="flex-row">
          {[
            { key: "all", label: "Tất cả" },
            { key: "ongoing", label: "Đang thực tập" },
            { key: "completed", label: "Đã hoàn thành" },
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
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, paddingBottom: 96 }}
          ListEmptyComponent={
            <View className="items-center py-14">
              <Text className="text-xs text-slate-400">
                {isStudent ? "Bạn chưa có hồ sơ thực tập doanh nghiệp." : "Không có sinh viên thực tập."}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
              <View className="flex-row justify-between items-start mb-2">
                <View className="flex-1">
                  <Text className="text-base font-bold text-slate-800">{item.studentName}</Text>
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
                  <Text className="text-xs text-slate-700 ml-2 font-medium">{item.company}</Text>
                </View>
                <View className="flex-row items-center">
                  <Ionicons name="person-outline" size={16} color="#64748b" />
                  <Text className="text-xs text-slate-600 ml-2">Mentor DN: {item.companyMentor}</Text>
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
                  Giữa kỳ:{" "}
                  <Text className="font-bold text-slate-800">{item.midtermScore ?? "--"}</Text>
                </Text>
                <Text className="text-xs text-slate-500">
                  Tổng kết:{" "}
                  <Text className="font-bold text-blue-600">{item.finalScore ?? "Chưa chấm"}</Text>
                </Text>
              </View>

              {canEdit && (
                <View style={{ flexDirection: "row", marginTop: 12 }}>
                  <TouchableOpacity
                    onPress={() => {
                      setScoringItem(item);
                      setMidtermInput(item.midtermScore != null ? String(item.midtermScore) : "");
                      setFinalInput(item.finalScore != null ? String(item.finalScore) : "");
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: "#eef2ff",
                      borderWidth: 1,
                      borderColor: "#c7d2fe",
                      paddingVertical: 8,
                      borderRadius: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 6,
                    }}
                  >
                    <Ionicons name="ribbon-outline" size={14} color="#4f46e5" />
                    <Text style={{ fontSize: 12, fontWeight: "700", color: "#4338ca", marginLeft: 4 }}>
                      Chấm điểm OJT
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
            backgroundColor: "#4f46e5",
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderRadius: 9999,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Ionicons name="add" size={20} color="#ffffff" />
          <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 4 }}>
            Thêm OJT
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal Chấm điểm OJT */}
      <Modal
        visible={Boolean(scoringItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setScoringItem(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 20 }}
        >
          <View style={{ backgroundColor: "#ffffff", borderRadius: 24, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 4 }}>
              Chấm Điểm Thực Tập Doanh Nghiệp
            </Text>
            <Text style={{ fontSize: 12, color: "#64748b", marginBottom: 14 }}>
              {scoringItem?.studentName} • {scoringItem?.company}
            </Text>

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Điểm giữa kỳ (0 - 10)
            </Text>
            <TextInput
              value={midtermInput}
              onChangeText={setMidtermInput}
              keyboardType="decimal-pad"
              placeholder="VD: 8.5"
              style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 12 }}
            />

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Điểm tổng kết (nhập sẽ chuyển sang Đã hoàn thành)
            </Text>
            <TextInput
              value={finalInput}
              onChangeText={setFinalInput}
              keyboardType="decimal-pad"
              placeholder="VD: 9.0 (để trống nếu chưa kết thúc)"
              style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 16 }}
            />

            <View style={{ flexDirection: "row" }}>
              <TouchableOpacity
                onPress={() => setScoringItem(null)}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
              >
                <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveScores}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#4f46e5", alignItems: "center" }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>Lưu điểm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Thêm / Sửa SV Thực tập */}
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
                {editingItem ? "Chỉnh Sửa Hồ Sơ Thực Tập" : "Đăng Ký Thực Tập Doanh Nghiệp Mới"}
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Sinh viên</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {students.map((s) => {
                  const active = studentId === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setStudentId(s.id)}
                      style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#4f46e5" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {s.studentCode} - {s.fullName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>GV Phụ trách</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {lecturers.map((l) => {
                  const active = supervisorId === l.id;
                  return (
                    <TouchableOpacity
                      key={l.id}
                      onPress={() => setSupervisorId(l.id)}
                      style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#2563eb" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {l.displayName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Doanh nghiệp *</Text>
              <TextInput value={company} onChangeText={setCompany} placeholder="VD: TMA Solutions" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 12 }} />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Vị trí thực tập *</Text>
              <TextInput value={position} onChangeText={setPosition} placeholder="VD: Mobile Developer Intern" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 12 }} />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Mentor doanh nghiệp</Text>
              <TextInput value={companyMentor} onChangeText={setCompanyMentor} placeholder="VD: Anh Minh Quân (Senior Dev)" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 16 }} />

              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity
                  onPress={() => setFormVisible(false)}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
                >
                  <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSave}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#4f46e5", alignItems: "center" }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>
                    {editingItem ? "Lưu thay đổi" : "Lưu thực tập"}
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
