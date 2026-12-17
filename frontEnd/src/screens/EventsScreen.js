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
  fetchEvents,
  fetchStudents,
  toggleEventRegistration,
  checkInEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  fetchEventParticipants,
  hasPermission,
} from "../services/api";

export default function EventsScreen({ navigation }) {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const canManageEvent = !isStudent && hasPermission(user?.role, "notification.send");

  const [events, setEvents] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Modal tạo / sửa sự kiện
  const [formVisible, setFormVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [title, setTitle] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [startAt, setStartAt] = useState("2026-12-26T08:30:00");
  const [location, setLocation] = useState("Hội trường A");
  const [points, setPoints] = useState("5");

  // Modal danh sách tham gia & điểm danh (kể cả SV walk-in)
  const [rosterEvent, setRosterEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [allStudents, setAllStudents] = useState([]);

  const loadEvents = async () => {
    try {
      const data = await fetchEvents(isStudent ? { studentId: user?.studentId } : {});
      setEvents(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", loadEvents);
    loadEvents();
    return unsubscribe;
  }, [navigation, user?.studentId, isStudent]);

  const handleToggleRegister = async (event) => {
    const res = await toggleEventRegistration(event.id, user?.studentId);
    if (!res.success && res.message) {
      Alert.alert("Thông báo", res.message);
      return;
    }
    loadEvents();
  };

  const handleCheckIn = async (event) => {
    if (isStudent) {
      Alert.alert(
        "Điểm danh sự kiện",
        `Xác nhận điểm danh sự kiện "${event.title}" để nhận +${event.points} Điểm Rèn Luyện?`,
        [
          { text: "Hủy" },
          {
            text: "Xác nhận",
            onPress: async () => {
              await checkInEvent(event.id, user?.studentId);
              loadEvents();
            },
          },
        ]
      );
    } else {
      const [list, stus] = await Promise.all([
        fetchEventParticipants(event.id),
        fetchStudents(),
      ]);
      setParticipants(list);
      setAllStudents(stus);
      setRosterEvent(event);
    }
  };

  const handleManualCheckIn = async (studentId) => {
    if (!rosterEvent) return;
    await checkInEvent(rosterEvent.id, studentId);
    const updated = await fetchEventParticipants(rosterEvent.id);
    setParticipants(updated);
    loadEvents();
  };

  const openFormModal = (ev = null) => {
    setEditingEvent(ev);
    setTitle(ev?.title || "");
    setSpeaker(ev?.speaker || "");
    setStartAt(ev?.startAt || "2026-12-26T08:30:00");
    setLocation(ev?.location || "Hội trường A");
    setPoints(ev?.points ? String(ev.points) : "5");
    setFormVisible(true);
  };

  const handleSaveEvent = async () => {
    if (!title.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập tên sự kiện.");
      return;
    }
    const payload = { title, speaker, startAt, location, points: Number(points) || 5 };
    if (editingEvent) {
      await updateEvent(editingEvent.id, payload);
    } else {
      await createEvent(payload, user?.id);
    }
    setFormVisible(false);
    loadEvents();
  };

  const handleDeleteEvent = (ev) => {
    Alert.alert("Xác nhận xóa sự kiện", `Xóa sự kiện "${ev.title}"?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          await deleteEvent(ev.id);
          loadEvents();
        },
      },
    ]);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredEvents = events.filter(
    (e) =>
      !q ||
      (e.title || "").toLowerCase().includes(q) ||
      (e.speaker || "").toLowerCase().includes(q) ||
      (e.location || "").toLowerCase().includes(q)
  );

  // Sinh viên chưa đăng ký trước (walk-in)
  const walkInStudents = allStudents.filter(
    (s) => !participants.some((p) => p.studentId === s.id)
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
            placeholder="Tìm sự kiện, diễn giả, địa điểm..."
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
        data={filteredEvents}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 14, paddingBottom: 96 }}
        ListEmptyComponent={
          <View className="items-center py-14">
            <Text className="text-xs text-slate-400">Không có sự kiện phù hợp.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
            <View className="flex-row justify-between items-start">
              <Text className="text-sm font-bold text-slate-800 flex-1 pr-2">{item.title}</Text>
              <View className="bg-blue-50 px-2 py-1 rounded-lg border border-blue-100">
                <Text className="text-[10px] font-bold text-blue-600">+{item.points} ĐRL</Text>
              </View>
            </View>

            <View className="mt-2 space-y-1">
              <Text className="text-xs text-slate-600">
                <Ionicons name="mic-outline" size={12} color="#64748b" /> Diễn giả: {item.speaker}
              </Text>
              <Text className="text-xs text-slate-600">
                <Ionicons name="time-outline" size={12} color="#64748b" /> {item.date}
              </Text>
              <Text className="text-xs text-slate-600">
                <Ionicons name="location-outline" size={12} color="#64748b" /> {item.location}
              </Text>
              <Text className="text-xs text-slate-600">
                <Ionicons name="people-outline" size={12} color="#64748b" /> Đăng ký:{" "}
                {item.registeredCount} SV • Đã điểm danh: {item.checkedInCount} SV
              </Text>
            </View>

            {isStudent ? (
              <View className="flex-row mt-3.5">
                {item.checkedIn ? (
                  <View className="flex-1 bg-emerald-50 border border-emerald-200 py-2.5 rounded-xl flex-row justify-center items-center">
                    <Ionicons name="checkmark-circle" size={16} color="#059669" />
                    <Text className="text-emerald-700 text-xs font-bold ml-1.5">
                      Đã điểm danh (+{item.points} ĐRL)
                    </Text>
                  </View>
                ) : (
                  <>
                    <TouchableOpacity
                      onPress={() => handleToggleRegister(item)}
                      className={`flex-1 py-2.5 rounded-xl items-center mr-2 border ${
                        item.isRegistered
                          ? "bg-slate-100 border-slate-200"
                          : "bg-white border-blue-600"
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          item.isRegistered ? "text-slate-600" : "text-blue-600"
                        }`}
                      >
                        {item.isRegistered ? "Hủy đăng ký" : "Đăng ký tham gia"}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleCheckIn(item)}
                      className="flex-1 bg-blue-600 py-2.5 rounded-xl flex-row justify-center items-center"
                    >
                      <Ionicons name="qr-code-outline" size={15} color="#ffffff" />
                      <Text className="text-white text-xs font-bold ml-1">Điểm danh</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            ) : (
              <View style={{ flexDirection: "row", marginTop: 14 }}>
                <TouchableOpacity
                  onPress={() => handleCheckIn(item)}
                  style={{
                    flex: 1,
                    backgroundColor: "#2563eb",
                    paddingVertical: 10,
                    borderRadius: 12,
                    flexDirection: "row",
                    justifyContent: "center",
                    alignItems: "center",
                    marginRight: canManageEvent ? 6 : 0,
                  }}
                >
                  <Ionicons name="people-outline" size={16} color="#ffffff" />
                  <Text style={{ color: "#ffffff", fontSize: 12, fontWeight: "700", marginLeft: 6 }}>
                    Điểm danh ({item.checkedInCount}/{item.registeredCount})
                  </Text>
                </TouchableOpacity>
                {canManageEvent && (
                  <>
                    <TouchableOpacity
                      onPress={() => openFormModal(item)}
                      style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: "#f1f5f9", marginRight: 6, justifyContent: "center" }}
                    >
                      <Ionicons name="create-outline" size={15} color="#334155" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteEvent(item)}
                      style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: "#fff1f2", borderWidth: 1, borderColor: "#fecdd3", justifyContent: "center" }}
                    >
                      <Ionicons name="trash-outline" size={15} color="#e11d48" />
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}
          </View>
        )}
      />

      {canManageEvent && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => openFormModal(null)}
          style={{
            position: "absolute",
            bottom: 24,
            right: 20,
            backgroundColor: "#7c3aed",
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderRadius: 9999,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Ionicons name="add" size={20} color="#ffffff" />
          <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 4 }}>
            Tạo sự kiện
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal Danh sách SV đăng ký & Điểm danh (kèm Walk-in) */}
      <Modal
        visible={Boolean(rosterEvent)}
        transparent
        animationType="slide"
        onRequestClose={() => setRosterEvent(null)}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "84%" }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a" }}>
              Điểm Danh Sự Kiện
            </Text>
            <Text style={{ fontSize: 12, color: "#64748b", marginTop: 2, marginBottom: 12 }}>
              {rosterEvent?.title} (+{rosterEvent?.points} ĐRL)
            </Text>

            <ScrollView style={{ maxHeight: 380 }}>
              <Text style={{ fontSize: 11, fontWeight: "800", color: "#64748b", textTransform: "uppercase", marginBottom: 6 }}>
                Đã đăng ký ({participants.length})
              </Text>
              {participants.length === 0 ? (
                <Text style={{ fontSize: 12, color: "#94a3b8", paddingVertical: 12 }}>
                  Chưa có sinh viên nào đăng ký trước.
                </Text>
              ) : (
                participants.map((p) => (
                  <View
                    key={p.id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: "#f1f5f9",
                    }}
                  >
                    <View>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: "#1e293b" }}>
                        {p.fullName}
                      </Text>
                      <Text style={{ fontSize: 11, color: "#64748b" }}>
                        {p.studentCode} • Lớp {p.className}
                      </Text>
                    </View>
                    {p.checkedIn ? (
                      <View style={{ backgroundColor: "#d1fae5", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}>
                        <Text style={{ fontSize: 11, fontWeight: "700", color: "#047857" }}>
                          Đã điểm danh
                        </Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        onPress={() => handleManualCheckIn(p.studentId)}
                        style={{ backgroundColor: "#2563eb", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: "700", color: "#ffffff" }}>
                          Điểm danh
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))
              )}

              {walkInStudents.length > 0 && (
                <View style={{ marginTop: 14 }}>
                  <Text style={{ fontSize: 11, fontWeight: "800", color: "#7c3aed", textTransform: "uppercase", marginBottom: 6 }}>
                    Điểm danh trực tiếp tại hội trường (Walk-in)
                  </Text>
                  {walkInStudents.map((s) => (
                    <View
                      key={s.id}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingVertical: 9,
                        borderBottomWidth: 1,
                        borderBottomColor: "#f1f5f9",
                      }}
                    >
                      <View>
                        <Text style={{ fontSize: 13, fontWeight: "700", color: "#334155" }}>
                          {s.fullName}
                        </Text>
                        <Text style={{ fontSize: 11, color: "#64748b" }}>
                          {s.studentCode} • Lớp {s.className}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleManualCheckIn(s.id)}
                        style={{ backgroundColor: "#f3e8ff", borderWidth: 1, borderColor: "#d8b4fe", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: "700", color: "#7e22ce" }}>
                          + Điểm danh
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>

            <TouchableOpacity
              onPress={() => setRosterEvent(null)}
              style={{ marginTop: 14, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center" }}
            >
              <Text style={{ fontWeight: "700", color: "#475569" }}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Tạo / Sửa sự kiện */}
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
                {editingEvent ? "Chỉnh Sửa Sự Kiện" : "Tạo Sự Kiện Khoa Mới"}
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Tên sự kiện *</Text>
              <TextInput value={title} onChangeText={setTitle} placeholder="VD: Seminar Kiến trúc Microservices" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 12 }} />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Diễn giả / Đơn vị tổ chức</Text>
              <TextInput value={speaker} onChangeText={setSpeaker} placeholder="VD: Tech Lead FPT Software" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 12 }} />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Thời gian (YYYY-MM-DDTHH:mm:00)</Text>
              <TextInput value={startAt} onChangeText={setStartAt} style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 12 }} />

              <View style={{ flexDirection: "row", marginBottom: 16 }}>
                <View style={{ flex: 2, marginRight: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Địa điểm</Text>
                  <TextInput value={location} onChangeText={setLocation} style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Điểm ĐRL</Text>
                  <TextInput value={points} onChangeText={setPoints} keyboardType="numeric" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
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
                  onPress={handleSaveEvent}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#7c3aed", alignItems: "center" }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>
                    {editingEvent ? "Lưu thay đổi" : "Tạo & Phát TB"}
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
