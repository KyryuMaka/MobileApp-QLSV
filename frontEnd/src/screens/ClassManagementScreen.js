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
  fetchClasses,
  fetchMajors,
  fetchLecturers,
  createClass,
  updateClass,
  deleteClass,
  assignClassAdvisor,
  hasPermission,
} from "../services/api";

export default function ClassManagementScreen({ navigation }) {
  const { user } = useAuth();
  const canManageClasses = hasPermission(user?.role, "student.create");

  const [classes, setClasses] = useState([]);
  const [majors, setMajors] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Modal Tạo / Sửa lớp
  const [formVisible, setFormVisible] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [className, setClassName] = useState("");
  const [courseYear, setCourseYear] = useState("K23 (2025 - 2029)");
  const [selectedMajorId, setSelectedMajorId] = useState("maj1");
  const [selectedAdvisorId, setSelectedAdvisorId] = useState(null);

  // Modal Gán / Đổi CVHT nhanh
  const [assignClass, setAssignClass] = useState(null);

  const loadAll = async () => {
    try {
      const [clsList, majList, lecList] = await Promise.all([
        fetchClasses(),
        fetchMajors(),
        fetchLecturers(),
      ]);
      setClasses(clsList);
      setMajors(majList);
      setLecturers(lecList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", loadAll);
    loadAll();
    return unsubscribe;
  }, [navigation]);

  const openFormModal = (cls = null) => {
    setEditingClass(cls);
    setClassName(cls?.className || "");
    setCourseYear(cls?.courseYear || "K23 (2025 - 2029)");
    setSelectedMajorId(cls?.majorId || majors[0]?.id || "maj1");
    setSelectedAdvisorId(cls ? cls.advisorId : lecturers[0]?.id || null);
    setFormVisible(true);
  };

  const handleSaveClass = async () => {
    const payload = {
      className,
      courseYear,
      majorId: selectedMajorId,
      advisorId: selectedAdvisorId,
    };
    const res = editingClass
      ? await updateClass(editingClass.id, payload, user?.id)
      : await createClass(payload, user?.id);
    if (!res.success) {
      Alert.alert("Không thể lưu lớp", res.message);
      return;
    }
    setFormVisible(false);
    loadAll();
  };

  const handleDeleteClass = (cls) => {
    Alert.alert("Xác nhận xóa lớp", `Xóa lớp sinh hoạt "${cls.className}"?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          const res = await deleteClass(cls.id, user?.id);
          if (!res.success) {
            Alert.alert("Không thể xóa", res.message);
            return;
          }
          loadAll();
        },
      },
    ]);
  };

  const handleAssignAdvisor = async (advisorId) => {
    if (!assignClass) return;
    await assignClassAdvisor(assignClass.id, advisorId, user?.id);
    setAssignClass(null);
    loadAll();
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredClasses = classes.filter(
    (c) =>
      !q ||
      c.className.toLowerCase().includes(q) ||
      (c.major || "").toLowerCase().includes(q) ||
      (c.advisor || "").toLowerCase().includes(q)
  );

  if (loading) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      {/* Thanh tìm kiếm */}
      <View style={{ padding: 12, backgroundColor: "#ffffff", borderBottomWidth: 1, borderBottomColor: "#e2e8f0" }}>
        <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#f1f5f9", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
          <Ionicons name="search" size={16} color="#64748b" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Tìm lớp, chuyên ngành hoặc CVHT..."
            placeholderTextColor="#94a3b8"
            style={{ flex: 1, marginLeft: 8, fontSize: 13, color: "#0f172a" }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={16} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={filteredClasses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 14, paddingBottom: 96 }}
        ListEmptyComponent={
          <View style={{ alignItems: "center", paddingVertical: 56 }}>
            <Text style={{ fontSize: 13, color: "#94a3b8" }}>Không có lớp sinh hoạt phù hợp.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() =>
                navigation.navigate("StudentsTab", {
                  screen: "StudentList",
                  params: { classId: item.id, className: item.className },
                })
              }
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
            </TouchableOpacity>

            <View className="flex-row items-center justify-between mt-3 pt-2.5 border-t border-slate-100">
              {canManageClasses ? (
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <TouchableOpacity
                    onPress={() => setAssignClass(item)}
                    className="bg-indigo-50 border border-indigo-200 px-2.5 py-1.5 rounded-xl flex-row items-center mr-1.5"
                  >
                    <Ionicons name="person-add-outline" size={14} color="#4f46e5" />
                    <Text className="text-[11px] font-bold text-indigo-700 ml-1">CVHT</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openFormModal(item)}
                    className="bg-blue-50 border border-blue-200 px-2.5 py-1.5 rounded-xl flex-row items-center mr-1.5"
                  >
                    <Ionicons name="create-outline" size={14} color="#2563eb" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDeleteClass(item)}
                    className="bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-xl flex-row items-center"
                  >
                    <Ionicons name="trash-outline" size={14} color="#e11d48" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View />
              )}

              <TouchableOpacity
                onPress={() =>
                  navigation.navigate("StudentsTab", {
                    screen: "StudentList",
                    params: { classId: item.id, className: item.className },
                  })
                }
                className="flex-row items-center"
              >
                <Text className="text-xs font-semibold text-blue-600 mr-1">
                  DS Sinh viên
                </Text>
                <Ionicons name="chevron-forward" size={14} color="#2563eb" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {canManageClasses && (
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
            Thêm lớp
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal Tạo / Sửa lớp */}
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
                {editingClass ? "Chỉnh Sửa Lớp Sinh Hoạt" : "Tạo Lớp Sinh Hoạt Mới"}
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Tên lớp *
              </Text>
              <TextInput
                value={className}
                onChangeText={setClassName}
                autoCapitalize="characters"
                placeholder="VD: 23DTH01"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  marginBottom: 12,
                }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Khóa học
              </Text>
              <TextInput
                value={courseYear}
                onChangeText={setCourseYear}
                placeholder="VD: K23 (2025 - 2029)"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  marginBottom: 12,
                }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Chuyên ngành
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {majors.map((m) => {
                  const active = selectedMajorId === m.id;
                  return (
                    <TouchableOpacity
                      key={m.id}
                      onPress={() => setSelectedMajorId(m.id)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 10,
                        marginRight: 8,
                        marginBottom: 8,
                        backgroundColor: active ? "#2563eb" : "#f1f5f9",
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                        {m.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Cố vấn học tập (CVHT)
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 16 }}>
                {lecturers.map((l) => {
                  const active = selectedAdvisorId === l.id;
                  return (
                    <TouchableOpacity
                      key={l.id}
                      onPress={() => setSelectedAdvisorId(l.id)}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        borderRadius: 10,
                        marginRight: 6,
                        marginBottom: 6,
                        backgroundColor: active ? "#4f46e5" : "#f1f5f9",
                      }}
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
                  onPress={handleSaveClass}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#2563eb", alignItems: "center" }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>
                    {editingClass ? "Lưu thay đổi" : "Tạo lớp"}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Gán / Đổi CVHT */}
      <Modal
        visible={Boolean(assignClass)}
        transparent
        animationType="fade"
        onRequestClose={() => setAssignClass(null)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setAssignClass(null)}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 4 }}>
              Phân Công Cố Vấn Học Tập
            </Text>
            <Text style={{ fontSize: 12, color: "#64748b", marginBottom: 14 }}>
              Lớp {assignClass?.className} • Hiện tại: {assignClass?.advisor}
            </Text>

            {lecturers.map((lec) => {
              const isCurrent = assignClass?.advisorId === lec.id;
              return (
                <TouchableOpacity
                  key={lec.id}
                  onPress={() => handleAssignAdvisor(lec.id)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingVertical: 12,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    marginBottom: 6,
                    backgroundColor: isCurrent ? "#eff6ff" : "#f8fafc",
                    borderWidth: 1,
                    borderColor: isCurrent ? "#2563eb" : "#e2e8f0",
                  }}
                >
                  <View>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: isCurrent ? "#1d4ed8" : "#1e293b" }}>
                      {lec.displayName} ({lec.lecturerCode})
                    </Text>
                    <Text style={{ fontSize: 11, color: "#64748b" }}>{lec.title}</Text>
                  </View>
                  {isCurrent && <Ionicons name="checkmark-circle" size={18} color="#2563eb" />}
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              onPress={() => setAssignClass(null)}
              style={{ marginTop: 8, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center" }}
            >
              <Text style={{ fontWeight: "700", color: "#475569" }}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}
