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
  fetchSemesters,
  fetchExams,
  fetchClasses,
  fetchSubjects,
  createExam,
  updateExam,
  deleteExam,
  hasPermission,
} from "../services/api";

export default function ExamScheduleScreen({ navigation }) {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const canManageExam = !isStudent && hasPermission(user?.role, "student.create");

  const [semesters, setSemesters] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSemesterId, setSelectedSemesterId] = useState("sem1");
  const [selectedClassId, setSelectedClassId] = useState("all");
  const [examType, setExamType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal tạo / sửa lịch thi
  const [formVisible, setFormVisible] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [newClassId, setNewClassId] = useState("");
  const [newSubjectId, setNewSubjectId] = useState("");
  const [newExamType, setNewExamType] = useState("final");
  const [newDate, setNewDate] = useState("2026-12-28");
  const [newStartTime, setNewStartTime] = useState("07:30");
  const [newEndTime, setNewEndTime] = useState("09:00");
  const [newRoom, setNewRoom] = useState("A2-201");
  const [newFormat, setNewFormat] = useState("Tự luận (Đề đóng)");

  const loadMetaAndExams = async (semId = selectedSemesterId, clsId = selectedClassId) => {
    setLoading(true);
    try {
      const [sems, clsList, subList] = await Promise.all([
        fetchSemesters(),
        fetchClasses(),
        fetchSubjects(),
      ]);
      setSemesters(sems);
      setClasses(clsList);
      setSubjects(subList);
      const data = await fetchExams({
        studentId: isStudent ? user?.studentId || "stu1" : null,
        classId: !isStudent && clsId !== "all" ? clsId : null,
        semesterId: semId,
        examType,
      });
      setExams(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSemesters().then((sems) => {
      setSemesters(sems);
      const current = sems.find((s) => s.isCurrent) || sems[0];
      if (current) setSelectedSemesterId(current.id);
    });
  }, []);

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", () =>
      loadMetaAndExams(selectedSemesterId, selectedClassId)
    );
    loadMetaAndExams(selectedSemesterId, selectedClassId);
    return unsubscribe;
  }, [navigation, isStudent, user?.studentId, selectedSemesterId, selectedClassId, examType]);

  const openFormModal = (item = null) => {
    setEditingExam(item);
    setNewClassId(item?.classId || classes[0]?.id || "");
    setNewSubjectId(item?.subjectId || subjects[0]?.id || "");
    setNewExamType(item?.examType || "final");
    setNewDate(item?.examDate || "2026-12-28");
    setNewStartTime(item?.startTime || "07:30");
    setNewEndTime(item?.endTime || "09:00");
    setNewRoom(item?.room || "A2-201");
    setNewFormat(item?.format || "Tự luận (Đề đóng)");
    setFormVisible(true);
  };

  const handleSaveExam = async () => {
    if (!newClassId || !newSubjectId || !newDate.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng chọn lớp, môn học và nhập ngày thi.");
      return;
    }
    const payload = {
      classId: newClassId,
      subjectId: newSubjectId,
      semesterId: selectedSemesterId,
      examDate: newDate.trim(),
      startTime: newStartTime.trim(),
      endTime: newEndTime.trim(),
      room: newRoom,
      examType: newExamType,
      format: newFormat,
    };
    if (editingExam) {
      await updateExam(editingExam.id, payload);
    } else {
      await createExam(payload);
    }
    setFormVisible(false);
    loadMetaAndExams();
  };

  const handleDeleteExam = (item) => {
    Alert.alert("Xác nhận xóa lịch thi", `Xóa lịch thi môn ${item.subjectName} (${item.className})?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          await deleteExam(item.id);
          loadMetaAndExams();
        },
      },
    ]);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredExams = exams.filter(
    (e) =>
      !q ||
      (e.subjectName || "").toLowerCase().includes(q) ||
      (e.subjectCode || "").toLowerCase().includes(q) ||
      (e.className || "").toLowerCase().includes(q) ||
      (e.room || "").toLowerCase().includes(q)
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      {/* Tìm kiếm, Bộ lọc Học kỳ, Lớp & Loại kỳ thi */}
      <View
        style={{
          backgroundColor: "#ffffff",
          padding: 12,
          borderBottomWidth: 1,
          borderBottomColor: "#e2e8f0",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#f1f5f9", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10 }}>
          <Ionicons name="search" size={16} color="#64748b" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Tìm môn thi, mã môn, phòng thi..."
            placeholderTextColor="#94a3b8"
            style={{ flex: 1, marginLeft: 8, fontSize: 13, color: "#0f172a" }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={16} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          {semesters.map((sem) => {
            const active = selectedSemesterId === sem.id;
            return (
              <TouchableOpacity
                key={sem.id}
                onPress={() => setSelectedSemesterId(sem.id)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 6,
                  borderRadius: 10,
                  marginRight: 8,
                  backgroundColor: active ? "#2563eb" : "#f1f5f9",
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                  {sem.code}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {!isStudent && classes.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
            {[{ id: "all", className: "Tất cả lớp" }, ...classes].map((cls) => {
              const active = selectedClassId === cls.id;
              return (
                <TouchableOpacity
                  key={cls.id}
                  onPress={() => setSelectedClassId(cls.id)}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 5,
                    borderRadius: 10,
                    marginRight: 6,
                    backgroundColor: active ? "#0f172a" : "#f1f5f9",
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                    {cls.className}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={{ flexDirection: "row" }}>
          {[
            { key: "all", label: "Tất cả" },
            { key: "midterm", label: "Giữa kỳ" },
            { key: "final", label: "Cuối kỳ" },
          ].map((tab) => {
            const active = examType === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setExamType(tab.key)}
                style={{
                  paddingHorizontal: 14,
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
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={filteredExams}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, paddingBottom: 96 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 64 }}>
              <Ionicons name="calendar-clear-outline" size={40} color="#94a3b8" />
              <Text style={{ fontSize: 14, fontWeight: "700", color: "#475569", marginTop: 10 }}>
                Chưa có lịch thi phù hợp
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isFinal = item.examType === "final";
            return (
              <View
                style={{
                  backgroundColor: "#ffffff",
                  padding: 16,
                  borderRadius: 18,
                  marginBottom: 12,
                  borderWidth: 1,
                  borderColor: "#f1f5f9",
                }}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Ionicons name="calendar" size={16} color="#2563eb" />
                    <Text style={{ fontSize: 13, fontWeight: "800", color: "#2563eb", marginLeft: 6 }}>
                      {item.examDate} • {item.startTime} - {item.endTime}
                    </Text>
                  </View>
                  <View
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 3,
                      borderRadius: 9999,
                      backgroundColor: isFinal ? "#ffe4e6" : "#fef3c7",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: "800",
                        color: isFinal ? "#be123c" : "#b45309",
                      }}
                    >
                      {isFinal ? "CUỐI KỲ" : "GIỮA KỲ"}
                    </Text>
                  </View>
                </View>

                <Text style={{ fontSize: 15, fontWeight: "800", color: "#0f172a", marginBottom: 8 }}>
                  {item.subjectCode} - {item.subjectName}
                </Text>

                <View style={{ backgroundColor: "#f8fafc", padding: 12, borderRadius: 12 }}>
                  <Text style={{ fontSize: 12, color: "#334155" }}>
                    <Text style={{ fontWeight: "700" }}>Phòng thi: </Text>
                    {item.room}
                  </Text>
                  <Text style={{ fontSize: 12, color: "#334155", marginTop: 3 }}>
                    <Text style={{ fontWeight: "700" }}>Hình thức: </Text>
                    {item.format}
                  </Text>
                  <Text style={{ fontSize: 12, color: "#334155", marginTop: 3 }}>
                    <Text style={{ fontWeight: "700" }}>Lớp: </Text>
                    {item.className} • {item.credits} tín chỉ
                  </Text>
                </View>

                {canManageExam && (
                  <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 10 }}>
                    <TouchableOpacity
                      onPress={() => openFormModal(item)}
                      style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#eff6ff", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, marginRight: 8 }}
                    >
                      <Ionicons name="create-outline" size={14} color="#2563eb" />
                      <Text style={{ fontSize: 11, fontWeight: "700", color: "#2563eb", marginLeft: 4 }}>Sửa</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteExam(item)}
                      style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#fff1f2", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 }}
                    >
                      <Ionicons name="trash-outline" size={14} color="#e11d48" />
                      <Text style={{ fontSize: 11, fontWeight: "700", color: "#e11d48", marginLeft: 4 }}>Xóa</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}

      {canManageExam && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => openFormModal(null)}
          style={{
            position: "absolute",
            bottom: 24,
            right: 20,
            backgroundColor: "#db2777",
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderRadius: 9999,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Ionicons name="add" size={20} color="#ffffff" />
          <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 4 }}>
            Tạo lịch thi
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal Tạo / Sửa Lịch Thi */}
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
                {editingExam ? "Chỉnh Sửa Lịch Thi" : "Tạo Lịch Thi Mới"}
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Lớp thi</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {classes.map((c) => {
                  const active = newClassId === c.id;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      onPress={() => setNewClassId(c.id)}
                      style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#db2777" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {c.className}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Môn thi</Text>
              <ScrollView style={{ maxHeight: 130, marginBottom: 12 }}>
                {subjects.map((sub) => {
                  const active = newSubjectId === sub.id;
                  return (
                    <TouchableOpacity
                      key={sub.id}
                      onPress={() => setNewSubjectId(sub.id)}
                      style={{
                        padding: 9,
                        borderRadius: 10,
                        marginBottom: 5,
                        borderWidth: 1,
                        borderColor: active ? "#db2777" : "#e2e8f0",
                        backgroundColor: active ? "#fdf2f8" : "#ffffff",
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#be185d" : "#1e293b" }}>
                        {sub.subjectCode} - {sub.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={{ flexDirection: "row", marginBottom: 12 }}>
                {[
                  { key: "midterm", label: "Giữa kỳ" },
                  { key: "final", label: "Cuối kỳ" },
                ].map((t) => {
                  const active = newExamType === t.key;
                  return (
                    <TouchableOpacity
                      key={t.key}
                      onPress={() => setNewExamType(t.key)}
                      style={{
                        flex: 1,
                        paddingVertical: 9,
                        borderRadius: 10,
                        marginRight: t.key === "midterm" ? 8 : 0,
                        alignItems: "center",
                        backgroundColor: active ? "#4f46e5" : "#f1f5f9",
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                        {t.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Ngày thi (YYYY-MM-DD)</Text>
              <TextInput value={newDate} onChangeText={setNewDate} style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 10 }} />

              <View style={{ flexDirection: "row", marginBottom: 10 }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Bắt đầu</Text>
                  <TextInput value={newStartTime} onChangeText={setNewStartTime} style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Kết thúc</Text>
                  <TextInput value={newEndTime} onChangeText={setNewEndTime} style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
                </View>
              </View>

              <View style={{ flexDirection: "row", marginBottom: 16 }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Phòng thi</Text>
                  <TextInput value={newRoom} onChangeText={setNewRoom} style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Hình thức</Text>
                  <TextInput value={newFormat} onChangeText={setNewFormat} style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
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
                  onPress={handleSaveExam}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#db2777", alignItems: "center" }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>
                    {editingExam ? "Lưu thay đổi" : "Lưu lịch thi"}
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
