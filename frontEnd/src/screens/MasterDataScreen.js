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
  hasPermission,
  fetchSemesters,
  createSemester,
  updateSemester,
  setCurrentSemester,
  deleteSemester,
  fetchMajors,
  createMajor,
  updateMajor,
  deleteMajor,
  fetchSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
} from "../services/api";

export default function MasterDataScreen({ navigation }) {
  const { user } = useAuth();
  const canManage = hasPermission(user?.role, "student.create");

  const [activeTab, setActiveTab] = useState("semesters"); // semesters | majors | subjects
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const [semesters, setSemesters] = useState([]);
  const [majors, setMajors] = useState([]);
  const [subjects, setSubjects] = useState([]);

  // Modal chung cho Tạo / Sửa
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Fields cho Học kỳ
  const [semCode, setSemCode] = useState("");
  const [semName, setSemName] = useState("");
  const [semStart, setSemStart] = useState("2027-01-15");
  const [semEnd, setSemEnd] = useState("2027-05-30");

  // Fields cho Chuyên ngành
  const [majCode, setMajCode] = useState("");
  const [majName, setMajName] = useState("");

  // Fields cho Môn học
  const [subCode, setSubCode] = useState("");
  const [subName, setSubName] = useState("");
  const [subCredits, setSubCredits] = useState("3");
  const [subMajorId, setSubMajorId] = useState("");

  const loadAll = async () => {
    try {
      const [sems, majs, subs] = await Promise.all([
        fetchSemesters(),
        fetchMajors(),
        fetchSubjects(),
      ]);
      setSemesters(sems);
      setMajors(majs);
      setSubjects(subs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", loadAll);
    loadAll();
    return unsubscribe;
  }, [navigation]);

  const openModal = (item = null) => {
    setEditingItem(item);
    if (activeTab === "semesters") {
      setSemCode(item?.code || "");
      setSemName(item?.name || "");
      setSemStart(item?.startDate || "2027-01-15");
      setSemEnd(item?.endDate || "2027-05-30");
    } else if (activeTab === "majors") {
      setMajCode(item?.code || "");
      setMajName(item?.name || "");
    } else {
      setSubCode(item?.subjectCode || "");
      setSubName(item?.name || "");
      setSubCredits(item?.credits ? String(item.credits) : "3");
      setSubMajorId(item?.majorId || majors[0]?.id || "");
    }
    setModalVisible(true);
  };

  const handleSave = async () => {
    let res;
    if (activeTab === "semesters") {
      res = editingItem
        ? await updateSemester(
            editingItem.id,
            { code: semCode, name: semName, startDate: semStart, endDate: semEnd },
            user?.id
          )
        : await createSemester(
            { code: semCode, name: semName, startDate: semStart, endDate: semEnd },
            user?.id
          );
    } else if (activeTab === "majors") {
      res = editingItem
        ? await updateMajor(editingItem.id, { code: majCode, name: majName }, user?.id)
        : await createMajor({ code: majCode, name: majName }, user?.id);
    } else {
      res = editingItem
        ? await updateSubject(
            editingItem.id,
            { subjectCode: subCode, name: subName, credits: Number(subCredits), majorId: subMajorId },
            user?.id
          )
        : await createSubject(
            { subjectCode: subCode, name: subName, credits: Number(subCredits), majorId: subMajorId },
            user?.id
          );
    }

    if (!res?.success) {
      Alert.alert("Không thể lưu", res?.message || "Đã xảy ra lỗi.");
      return;
    }
    setModalVisible(false);
    loadAll();
  };

  const handleDelete = (item) => {
    const label =
      activeTab === "semesters"
        ? `học kỳ ${item.code}`
        : activeTab === "majors"
        ? `chuyên ngành ${item.name}`
        : `môn học ${item.subjectCode} - ${item.name}`;

    Alert.alert("Xác nhận xóa", `Bạn có chắc muốn xóa ${label}?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          const res =
            activeTab === "semesters"
              ? await deleteSemester(item.id, user?.id)
              : activeTab === "majors"
              ? await deleteMajor(item.id, user?.id)
              : await deleteSubject(item.id, user?.id);
          if (!res?.success) {
            Alert.alert("Không thể xóa", res?.message || "Dữ liệu đang được sử dụng.");
            return;
          }
          loadAll();
        },
      },
    ]);
  };

  const handleSetCurrentSemester = async (sem) => {
    await setCurrentSemester(sem.id, user?.id);
    loadAll();
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredSemesters = semesters.filter(
    (s) => s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
  );
  const filteredMajors = majors.filter(
    (m) => m.code.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)
  );
  const filteredSubjects = subjects.filter(
    (s) =>
      s.subjectCode.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      (s.majorName || "").toLowerCase().includes(q)
  );

  const currentData =
    activeTab === "semesters"
      ? filteredSemesters
      : activeTab === "majors"
      ? filteredMajors
      : filteredSubjects;

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      {/* Tabs & Tìm kiếm */}
      <View
        style={{
          backgroundColor: "#ffffff",
          padding: 14,
          borderBottomWidth: 1,
          borderBottomColor: "#e2e8f0",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            backgroundColor: "#f1f5f9",
            padding: 4,
            borderRadius: 12,
            marginBottom: 10,
          }}
        >
          {[
            { key: "semesters", label: `Học kỳ (${semesters.length})` },
            { key: "majors", label: `Ngành (${majors.length})` },
            { key: "subjects", label: `Môn học (${subjects.length})` },
          ].map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => {
                  setActiveTab(tab.key);
                  setSearchQuery("");
                }}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 9,
                  alignItems: "center",
                  backgroundColor: active ? "#2563eb" : "transparent",
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: active ? "#ffffff" : "#475569",
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#f1f5f9",
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 8,
          }}
        >
          <Ionicons name="search" size={16} color="#64748b" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Tìm theo mã hoặc tên..."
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

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={currentData}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, paddingBottom: 96 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 56 }}>
              <Text style={{ fontSize: 13, color: "#94a3b8" }}>Không có dữ liệu phù hợp.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View
              style={{
                backgroundColor: "#ffffff",
                padding: 15,
                borderRadius: 16,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: item.isCurrent ? "#93c5fd" : "#f1f5f9",
              }}
            >
              {activeTab === "semesters" && (
                <>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Text style={{ fontSize: 15, fontWeight: "800", color: "#0f172a" }}>
                      {item.code}
                    </Text>
                    {item.isCurrent ? (
                      <View style={{ backgroundColor: "#dbeafe", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 9999 }}>
                        <Text style={{ fontSize: 10, fontWeight: "800", color: "#1d4ed8" }}>
                          HỌC KỲ HIỆN TẠI
                        </Text>
                      </View>
                    ) : canManage ? (
                      <TouchableOpacity
                        onPress={() => handleSetCurrentSemester(item)}
                        style={{ backgroundColor: "#f1f5f9", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: "700", color: "#334155" }}>
                          Đặt kỳ hiện tại
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: "600", color: "#334155", marginTop: 4 }}>
                    {item.name}
                  </Text>
                  <Text style={{ fontSize: 11, color: "#64748b", marginTop: 3 }}>
                    Thời gian: {item.startDate} → {item.endDate}
                  </Text>
                </>
              )}

              {activeTab === "majors" && (
                <>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Text style={{ fontSize: 15, fontWeight: "800", color: "#0f172a", flex: 1 }}>
                      {item.name}
                    </Text>
                    <View style={{ backgroundColor: "#eef2ff", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: "800", color: "#4338ca" }}>{item.code}</Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                    {item.classCount} lớp sinh hoạt • {item.subjectCount} môn học
                  </Text>
                </>
              )}

              {activeTab === "subjects" && (
                <>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={{ fontSize: 14, fontWeight: "800", color: "#0f172a" }}>
                        {item.subjectCode} - {item.name}
                      </Text>
                      <Text style={{ fontSize: 11, color: "#64748b", marginTop: 3 }}>
                        Chuyên ngành: {item.majorName || "Chung"}
                      </Text>
                    </View>
                    <View style={{ backgroundColor: "#ecfdf5", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: "800", color: "#047857" }}>
                        {item.credits} TC
                      </Text>
                    </View>
                  </View>
                </>
              )}

              {canManage && (
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "flex-end",
                    marginTop: 10,
                    paddingTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: "#f1f5f9",
                  }}
                >
                  <TouchableOpacity
                    onPress={() => openModal(item)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: "#eff6ff",
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 10,
                      marginRight: 8,
                    }}
                  >
                    <Ionicons name="create-outline" size={14} color="#2563eb" />
                    <Text style={{ fontSize: 11, fontWeight: "700", color: "#2563eb", marginLeft: 4 }}>
                      Sửa
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDelete(item)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: "#fff1f2",
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 10,
                    }}
                  >
                    <Ionicons name="trash-outline" size={14} color="#e11d48" />
                    <Text style={{ fontSize: 11, fontWeight: "700", color: "#e11d48", marginLeft: 4 }}>
                      Xóa
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        />
      )}

      {canManage && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => openModal(null)}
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
            {activeTab === "semesters"
              ? "Thêm học kỳ"
              : activeTab === "majors"
              ? "Thêm ngành"
              : "Thêm môn học"}
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal Thêm / Sửa Danh mục */}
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
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "85%" }}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
                {editingItem ? "Chỉnh Sửa " : "Thêm Mới "}
                {activeTab === "semesters"
                  ? "Học Kỳ"
                  : activeTab === "majors"
                  ? "Chuyên Ngành"
                  : "Môn Học"}
              </Text>

              {activeTab === "semesters" && (
                <>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Mã học kỳ *</Text>
                  <TextInput value={semCode} onChangeText={setSemCode} autoCapitalize="characters" placeholder="VD: HK1-2027" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 10 }} />

                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Tên học kỳ *</Text>
                  <TextInput value={semName} onChangeText={setSemName} placeholder="VD: Học kỳ 1 năm học 2027-2028" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 10 }} />

                  <View style={{ flexDirection: "row", marginBottom: 16 }}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Ngày bắt đầu</Text>
                      <TextInput value={semStart} onChangeText={setSemStart} placeholder="YYYY-MM-DD" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Ngày kết thúc</Text>
                      <TextInput value={semEnd} onChangeText={setSemEnd} placeholder="YYYY-MM-DD" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
                    </View>
                  </View>
                </>
              )}

              {activeTab === "majors" && (
                <>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Mã chuyên ngành *</Text>
                  <TextInput value={majCode} onChangeText={setMajCode} autoCapitalize="characters" placeholder="VD: AI" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 10 }} />

                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Tên chuyên ngành *</Text>
                  <TextInput value={majName} onChangeText={setMajName} placeholder="VD: Trí tuệ Nhân tạo" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 16 }} />
                </>
              )}

              {activeTab === "subjects" && (
                <>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Mã môn học *</Text>
                  <TextInput value={subCode} onChangeText={setSubCode} autoCapitalize="characters" placeholder="VD: IT409" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 10 }} />

                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Tên môn học *</Text>
                  <TextInput value={subName} onChangeText={setSubName} placeholder="VD: Học Máy Ứng Dụng" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 10 }} />

                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Số tín chỉ</Text>
                  <TextInput value={subCredits} onChangeText={setSubCredits} keyboardType="numeric" placeholder="3" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 12 }} />

                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Chuyên ngành</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 16 }}>
                    {majors.map((m) => {
                      const active = subMajorId === m.id;
                      return (
                        <TouchableOpacity
                          key={m.id}
                          onPress={() => setSubMajorId(m.id)}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 7,
                            borderRadius: 10,
                            marginRight: 6,
                            marginBottom: 6,
                            backgroundColor: active ? "#2563eb" : "#f1f5f9",
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                            {m.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity
                  onPress={() => setModalVisible(false)}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
                >
                  <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSave}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#2563eb", alignItems: "center" }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>Lưu</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
