import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import TextInput from "../components/AppTextInput";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import {
  hasPermission,
  fetchTimetable,
  fetchAttendanceSession,
  saveAttendanceBatch,
  fetchStudentAttendanceSummary,
} from "../services/api";

const STATUS_OPTIONS = [
  { key: "present", label: "Có mặt", bg: "#d1fae5", color: "#047857", activeBg: "#059669" },
  { key: "late", label: "Trễ", bg: "#fef3c7", color: "#b45309", activeBg: "#d97706" },
  { key: "absent", label: "Vắng", bg: "#ffe4e6", color: "#be123c", activeBg: "#e11d48" },
];

const getStatusStyle = (status) =>
  STATUS_OPTIONS.find((s) => s.key === status) || STATUS_OPTIONS[0];

const pad2 = (n) => String(n).padStart(2, "0");
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const shiftISODate = (iso, deltaDays) => {
  const [y, m, d] = (iso || todayISO()).split("-").map(Number);
  if (!y || !m || !d) return todayISO();
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
};

export default function AttendanceScreen({ navigation }) {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const canManageAttendance = hasPermission(user?.role, "attendance.manage");

  // State cho Sinh viên
  const [studentSummary, setStudentSummary] = useState(null);

  // State cho Giảng viên / Admin / Super Admin
  const [slots, setSlots] = useState([]);
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [sessionDate, setSessionDate] = useState("2026-12-14");
  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const initLoad = async () => {
    setLoading(true);
    try {
      if (isStudent) {
        const summary = await fetchStudentAttendanceSummary(user?.studentId || "stu1");
        setStudentSummary(summary);
      } else {
        const tt = await fetchTimetable(
          user?.role === "lecturer" ? { lecturerId: user?.lecturerId } : {}
        );
        setSlots(tt);
        setSelectedSlotId((prev) => prev || tt[0]?.id || null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", initLoad);
    initLoad();
    return unsubscribe;
  }, [navigation, isStudent, user?.studentId, user?.lecturerId, user?.role]);

  useEffect(() => {
    if (isStudent || !selectedSlotId) return;
    let mounted = true;
    fetchAttendanceSession({ timetableId: selectedSlotId, sessionDate }).then((rows) => {
      if (mounted) setRoster(rows);
    });
    return () => {
      mounted = false;
    };
  }, [isStudent, selectedSlotId, sessionDate]);

  const handleSetStatus = (studentId, nextStatus) => {
    setRoster((prev) =>
      prev.map((row) =>
        row.studentId === studentId ? { ...row, status: nextStatus } : row
      )
    );
  };

  const handleSetNote = (studentId, note) => {
    setRoster((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, note } : row))
    );
  };

  const handleMarkAllPresent = () => {
    setRoster((prev) => prev.map((row) => ({ ...row, status: "present" })));
  };

  const handleSaveSession = async () => {
    if (!selectedSlotId) return;
    setSaving(true);
    try {
      await saveAttendanceBatch({
        timetableId: selectedSlotId,
        sessionDate,
        records: roster,
        lecturerId: user?.lecturerId || null,
        recordedByUserId: user?.id || null,
      });
      Alert.alert("Thành công", `Đã lưu bảng điểm danh ngày ${sessionDate}!`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#f8fafc", alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  // ================= CHẾ ĐỘ SINH VIÊN: XEM CHUYÊN CẦN =================
  if (isStudent) {
    const stats = studentSummary?.stats || {
      total: 0,
      present: 0,
      late: 0,
      absent: 0,
      attendanceRate: 100,
      absentRate: 0,
      isAtRisk: false,
    };
    const records = studentSummary?.records || [];

    return (
      <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
        <View style={{ padding: 14 }}>
          {/* Tóm tắt chuyên cần */}
          <View
            style={{
              backgroundColor: "#ffffff",
              padding: 16,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: "#e2e8f0",
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <View>
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>
                  Tỉ lệ chuyên cần
                </Text>
                <Text style={{ fontSize: 28, fontWeight: "900", color: stats.isAtRisk ? "#e11d48" : "#059669", marginTop: 2 }}>
                  {stats.attendanceRate}%
                </Text>
              </View>
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 9999,
                  backgroundColor: stats.isAtRisk ? "#ffe4e6" : "#d1fae5",
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: stats.isAtRisk ? "#be123c" : "#047857" }}>
                  {stats.isAtRisk ? "Cảnh báo vắng > 20%" : "Đủ điều kiện dự thi"}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: "row", backgroundColor: "#f8fafc", borderRadius: 12, padding: 10 }}>
              <View style={{ flex: 1, alignItems: "center" }}>
                <Text style={{ fontSize: 16, fontWeight: "800", color: "#059669" }}>{stats.present}</Text>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Có mặt</Text>
              </View>
              <View style={{ flex: 1, alignItems: "center" }}>
                <Text style={{ fontSize: 16, fontWeight: "800", color: "#d97706" }}>{stats.late}</Text>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Đi trễ</Text>
              </View>
              <View style={{ flex: 1, alignItems: "center" }}>
                <Text style={{ fontSize: 16, fontWeight: "800", color: "#e11d48" }}>{stats.absent}</Text>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Vắng</Text>
              </View>
            </View>
          </View>
        </View>

        <FlatList
          data={records}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 36 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 50 }}>
              <Text style={{ fontSize: 13, color: "#94a3b8" }}>Chưa có dữ liệu điểm danh.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const meta = getStatusStyle(item.status);
            return (
              <View
                style={{
                  backgroundColor: "#ffffff",
                  padding: 14,
                  borderRadius: 16,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: "#f1f5f9",
                }}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: "#0f172a" }}>
                      {item.subjectCode} - {item.subjectName}
                    </Text>
                    <Text style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                      Ngày {item.sessionDate} • {item.time} • Phòng {item.room}
                    </Text>
                    <Text style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                      GV: {item.lecturer}
                    </Text>
                    {item.note ? (
                      <Text style={{ fontSize: 11, color: "#d97706", marginTop: 4 }}>
                        Ghi chú: {item.note}
                      </Text>
                    ) : null}
                  </View>
                  <View
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 9999,
                      backgroundColor: meta.bg,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "700", color: meta.color }}>
                      {meta.label}
                    </Text>
                  </View>
                </View>
              </View>
            );
          }}
        />
      </View>
    );
  }

  // ================= CHẾ ĐỘ GIẢNG VIÊN / ADMIN: ĐIỂM DANH LỚP =================
  if (!canManageAttendance) {
    return (
      <View style={{ flex: 1, backgroundColor: "#f8fafc", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Ionicons name="lock-closed" size={44} color="#94a3b8" />
        <Text style={{ fontSize: 16, fontWeight: "700", color: "#334155", marginTop: 10 }}>
          Không có quyền điểm danh
        </Text>
        <Text style={{ fontSize: 12, color: "#64748b", textAlign: "center", marginTop: 4 }}>
          Vai trò hiện tại chưa được cấp quyền điểm danh (attendance.manage).
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#f8fafc" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      {/* Chọn buổi học & ngày điểm danh */}
      <View
        style={{
          backgroundColor: "#ffffff",
          padding: 14,
          borderBottomWidth: 1,
          borderBottomColor: "#e2e8f0",
        }}
      >
        <Text style={{ fontSize: 11, fontWeight: "700", color: "#64748b", marginBottom: 6 }}>
          CHỌN LỚP HỌC PHẦN
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          {slots.map((slot) => {
            const active = selectedSlotId === slot.id;
            return (
              <TouchableOpacity
                key={slot.id}
                onPress={() => setSelectedSlotId(slot.id)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  marginRight: 8,
                  backgroundColor: active ? "#2563eb" : "#f1f5f9",
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#1e293b" }}>
                  {slot.classGroup} • {slot.subjectCode}
                </Text>
                <Text style={{ fontSize: 10, color: active ? "#bfdbfe" : "#64748b", marginTop: 1 }}>
                  {slot.subjectName}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: "#334155" }}>
            Ngày buổi học:
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <TouchableOpacity
              onPress={() => setSessionDate((d) => shiftISODate(d, -1))}
              style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center", marginRight: 6 }}
            >
              <Ionicons name="chevron-back" size={16} color="#334155" />
            </TouchableOpacity>
            <TextInput
              value={sessionDate}
              onChangeText={setSessionDate}
              placeholder="2026-12-14"
              style={{
                borderWidth: 1,
                borderColor: "#cbd5e1",
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 5,
                fontSize: 13,
                fontWeight: "700",
                color: "#1e293b",
                minWidth: 112,
                textAlign: "center",
              }}
            />
            <TouchableOpacity
              onPress={() => setSessionDate((d) => shiftISODate(d, 1))}
              style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center", marginLeft: 6 }}
            >
              <Ionicons name="chevron-forward" size={16} color="#334155" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ flexDirection: "row" }}>
            <TouchableOpacity
              onPress={() => setSessionDate(todayISO())}
              style={{ backgroundColor: "#eff6ff", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, marginRight: 6 }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#2563eb" }}>Hôm nay</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSessionDate("2026-12-14")}
              style={{ backgroundColor: "#f1f5f9", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#475569" }}>14/12/2026</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleMarkAllPresent}
            style={{ backgroundColor: "#ecfdf5", borderWidth: 1, borderColor: "#a7f3d0", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
          >
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#047857" }}>Tất cả Có mặt</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Danh sách sinh viên điểm danh */}
      <FlatList
        data={roster}
        keyExtractor={(item) => item.studentId}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 14, paddingBottom: 100 }}
        renderItem={({ item }) => (
          <View
            style={{
              backgroundColor: "#ffffff",
              padding: 14,
              borderRadius: 16,
              marginBottom: 10,
              borderWidth: 1,
              borderColor: "#f1f5f9",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
              <Image
                source={{ uri: item.avatar }}
                style={{ width: 40, height: 40, borderRadius: 20, marginRight: 10, backgroundColor: "#e2e8f0" }}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: "#0f172a" }}>
                  {item.fullName}
                </Text>
                <Text style={{ fontSize: 12, color: "#64748b" }}>{item.studentCode}</Text>
              </View>
            </View>

            <View style={{ flexDirection: "row" }}>
              {STATUS_OPTIONS.map((opt) => {
                const active = item.status === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => handleSetStatus(item.studentId, opt.key)}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      borderRadius: 10,
                      marginRight: opt.key === "absent" ? 0 : 6,
                      alignItems: "center",
                      backgroundColor: active ? opt.activeBg : "#f1f5f9",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: active ? "#ffffff" : "#475569",
                      }}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              value={item.note || ""}
              onChangeText={(txt) => handleSetNote(item.studentId, txt)}
              placeholder="Ghi chú (VD: Trễ 10 phút, nghỉ có phép...)"
              placeholderTextColor="#94a3b8"
              style={{
                marginTop: 8,
                borderWidth: 1,
                borderColor: "#e2e8f0",
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 6,
                fontSize: 12,
                color: "#334155",
                backgroundColor: "#f8fafc",
              }}
            />
          </View>
        )}
      />

      {/* Nút Lưu điểm danh */}
      <View
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: "#ffffff",
          padding: 14,
          borderTopWidth: 1,
          borderTopColor: "#e2e8f0",
        }}
      >
        <TouchableOpacity
          onPress={handleSaveSession}
          disabled={saving}
          style={{
            backgroundColor: "#2563eb",
            paddingVertical: 14,
            borderRadius: 14,
            alignItems: "center",
          }}
        >
          {saving ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={{ color: "#ffffff", fontWeight: "800", fontSize: 14 }}>
              Lưu Bảng Điểm Danh ({roster.length} SV)
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
