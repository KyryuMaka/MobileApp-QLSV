import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import TextInput from "../components/AppTextInput";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import {
  fetchTimetable,
  fetchClasses,
  fetchSubjects,
  fetchLecturers,
  fetchSemesters,
  createTimetableSlot,
  updateTimetableSlot,
  deleteTimetableSlot,
  hasPermission,
} from "../services/api";

const WEEKDAY_HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];
const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);

const pad2 = (n) => String(n).padStart(2, "0");

const formatISODate = (date) =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

const formatVNDate = (date) =>
  `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;

// Quy đổi Date.getDay() (0=CN, 1=T2..6=T7) sang chuẩn TKB (2=T2..8=CN)
const toTimetableDay = (date) => {
  const d = date.getDay();
  return d === 0 ? 8 : d + 1;
};

// Lấy ngày Thứ 2 đầu tuần của 1 Date bất kỳ
const getMondayOfWeek = (date) => {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
};

const addDays = (date, amount) => {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + amount);
  return copy;
};

// Tính số tuần trong tháng (Tuần 1..5)
const getWeekOfMonth = (date) => {
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const firstOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
  return Math.ceil((date.getDate() + firstOffset) / 7);
};

// Tạo lưới lịch tháng (mỗi ô là Date hoặc null)
const buildMonthCalendarCells = (year, month) => {
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const leadingBlanks = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;

  const cells = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(new Date(year, month - 1, d));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
};

export default function ScheduleScreen({ navigation }) {
  const { user } = useAuth();
  const isAdminSide = user?.role === "admin" || user?.role === "super_admin";
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const [viewMode, setViewMode] = useState("week"); // "week" | "month"
  const [selectedDate, setSelectedDate] = useState(today);
  const [allSchedules, setAllSchedules] = useState([]);
  const [filterClassId, setFilterClassId] = useState("all");
  const [loading, setLoading] = useState(true);

  // Modal chọn nhanh Tháng & Năm
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerYear, setPickerYear] = useState(today.getFullYear());

  // Modal Xếp / Sửa lịch học (Admin / Super Admin)
  const canManageSchedule = hasPermission(user?.role, "student.create");
  const [formVisible, setFormVisible] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [newClassId, setNewClassId] = useState("");
  const [newSubjectId, setNewSubjectId] = useState("");
  const [newLecturerId, setNewLecturerId] = useState("");
  const [newSemesterId, setNewSemesterId] = useState("");
  const [newDayOfWeek, setNewDayOfWeek] = useState(2);
  const [newStartTime, setNewStartTime] = useState("07:30");
  const [newEndTime, setNewEndTime] = useState("11:00");
  const [newRoom, setNewRoom] = useState("A2-301");
  const [newType, setNewType] = useState("offline");

  const studentId = user?.role === "student" ? user?.studentId || "stu1" : null;
  const lecturerId = user?.role === "lecturer" ? user?.lecturerId : null;

  const loadAllSchedules = async () => {
    setLoading(true);
    try {
      const [data, clsList] = await Promise.all([
        fetchTimetable({
          studentId,
          lecturerId,
          classId: isAdminSide && filterClassId !== "all" ? filterClassId : null,
        }),
        isAdminSide ? fetchClasses() : Promise.resolve([]),
      ]);
      setAllSchedules(data);
      if (isAdminSide) setClasses(clsList);
    } catch (err) {
      console.error("Lỗi tải thời khóa biểu:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", loadAllSchedules);
    loadAllSchedules();
    return unsubscribe;
  }, [navigation, studentId, lecturerId, filterClassId, isAdminSide]);

  const openFormModal = async (slot = null) => {
    const [clsList, subList, lecList, semList] = await Promise.all([
      fetchClasses(),
      fetchSubjects(),
      fetchLecturers(),
      fetchSemesters(),
    ]);
    setClasses(clsList);
    setSubjects(subList);
    setLecturers(lecList);
    setSemesters(semList);
    setEditingSlot(slot);
    setNewClassId(slot?.classId || clsList[0]?.id || "");
    setNewSubjectId(slot?.subjectId || subList[0]?.id || "");
    setNewLecturerId(slot?.lecturerId || lecList[0]?.id || "");
    const curSem = semList.find((s) => s.isCurrent) || semList[0];
    setNewSemesterId(slot?.semesterId || curSem?.id || "sem1");
    setNewDayOfWeek(slot?.dayOfWeek || toTimetableDay(selectedDate));
    setNewStartTime(slot?.startTime || "07:30");
    setNewEndTime(slot?.endTime || "11:00");
    setNewRoom(slot?.room || "A2-301");
    setNewType(slot?.type || "offline");
    setFormVisible(true);
  };

  const handleSaveSlot = async () => {
    if (!newClassId || !newSubjectId || !newLecturerId) {
      Alert.alert("Thiếu thông tin", "Vui lòng chọn lớp, môn học và giảng viên.");
      return;
    }
    const payload = {
      classId: newClassId,
      subjectId: newSubjectId,
      lecturerId: newLecturerId,
      semesterId: newSemesterId,
      dayOfWeek: newDayOfWeek,
      startTime: newStartTime,
      endTime: newEndTime,
      room: newRoom,
      type: newType,
    };
    if (editingSlot) {
      await updateTimetableSlot(editingSlot.id, payload);
    } else {
      await createTimetableSlot(payload);
    }
    setFormVisible(false);
    loadAllSchedules();
  };

  const handleDeleteSlot = (slot) => {
    Alert.alert(
      "Xác nhận xóa buổi học",
      `Xóa tiết ${slot.subjectName} (${slot.classGroup} - ${slot.time}) khỏi thời khóa biểu?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            await deleteTimetableSlot(slot.id);
            loadAllSchedules();
          },
        },
      ]
    );
  };

  const selectedYear = selectedDate.getFullYear();
  const selectedMonth = selectedDate.getMonth() + 1;
  const selectedISO = formatISODate(selectedDate);
  const todayISO = formatISODate(today);

  // Kiểm tra danh sách tiết học cho 1 ngày bất kỳ
  const getSchedulesForDate = (date) => {
    const iso = formatISODate(date);
    const dow = toTimetableDay(date);
    return allSchedules.filter((item) => {
      const matchesDay = Number(item.dayOfWeek) === dow;
      const afterStart = !item.startDate || iso >= item.startDate;
      const beforeEnd = !item.endDate || iso <= item.endDate;
      return matchesDay && afterStart && beforeEnd;
    });
  };

  // 7 ngày trong tuần hiện tại
  const weekDays = useMemo(() => {
    const monday = getMondayOfWeek(selectedDate);
    return Array.from({ length: 7 }, (_, idx) => addDays(monday, idx));
  }, [selectedDate]);

  // Các ô ngày trong lưới Tháng
  const monthCells = useMemo(
    () => buildMonthCalendarCells(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  );

  const daySchedules = useMemo(
    () => getSchedulesForDate(selectedDate),
    [allSchedules, selectedDate]
  );

  // Điều hướng Tuần / Tháng / Năm
  const shiftWeek = (deltaWeeks) => {
    setSelectedDate((prev) => addDays(prev, deltaWeeks * 7));
  };

  const shiftMonth = (deltaMonths) => {
    setSelectedDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + deltaMonths, 1));
  };

  const handleSelectMonthYear = (year, month) => {
    setSelectedDate(new Date(year, month - 1, 1));
    setPickerVisible(false);
  };

  const goToToday = () => {
    setSelectedDate(today);
  };

  const weekStart = weekDays[0];
  const weekEnd = weekDays[6];
  const weekNumber = getWeekOfMonth(selectedDate);

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      {/* 1. Thanh chọn Tháng / Năm & Chế độ xem Tuần / Tháng */}
      <View
        style={{
          backgroundColor: "#ffffff",
          paddingHorizontal: 14,
          paddingTop: 12,
          paddingBottom: 10,
          borderBottomWidth: 1,
          borderBottomColor: "#e2e8f0",
        }}
      >
        {/* Hàng 1: Nút chọn Tháng/Năm + Nút Hôm nay */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <TouchableOpacity
              onPress={() => shiftMonth(-1)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: "#f1f5f9",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="chevron-back" size={18} color="#334155" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setPickerYear(selectedYear);
                setPickerVisible(true);
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 12,
                paddingVertical: 7,
                marginHorizontal: 6,
                borderRadius: 10,
                backgroundColor: "#eff6ff",
                borderWidth: 1,
                borderColor: "#bfdbfe",
              }}
            >
              <Ionicons name="calendar-outline" size={15} color="#2563eb" />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "800",
                  color: "#1d4ed8",
                  marginLeft: 6,
                  marginRight: 4,
                }}
              >
                Tháng {selectedMonth} / {selectedYear}
              </Text>
              <Ionicons name="chevron-down" size={14} color="#2563eb" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => shiftMonth(1)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: "#f1f5f9",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="chevron-forward" size={18} color="#334155" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={goToToday}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
              backgroundColor: "#f1f5f9",
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: "#2563eb" }}>Hôm nay</Text>
          </TouchableOpacity>
        </View>

        {/* Bộ lọc theo Lớp dành cho Admin / Super Admin */}
        {isAdminSide && classes.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
            {[{ id: "all", className: "Tất cả lớp" }, ...classes].map((cls) => {
              const active = filterClassId === cls.id;
              return (
                <TouchableOpacity
                  key={cls.id}
                  onPress={() => setFilterClassId(cls.id)}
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

        {/* Hàng 2: Chuyển chế độ Tuần / Tháng + Điều hướng Tuần */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              backgroundColor: "#f1f5f9",
              padding: 3,
              borderRadius: 10,
            }}
          >
            {[
              { key: "week", label: "Theo Tuần" },
              { key: "month", label: "Theo Tháng" },
            ].map((m) => {
              const active = viewMode === m.key;
              return (
                <TouchableOpacity
                  key={m.key}
                  onPress={() => setViewMode(m.key)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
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
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {viewMode === "week" && (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <TouchableOpacity
                onPress={() => shiftWeek(-1)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  backgroundColor: "#f1f5f9",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="arrow-back" size={14} color="#334155" />
              </TouchableOpacity>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: "#334155",
                  marginHorizontal: 8,
                }}
              >
                Tuần {weekNumber} ({formatVNDate(weekStart)} - {formatVNDate(weekEnd)})
              </Text>
              <TouchableOpacity
                onPress={() => shiftWeek(1)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  backgroundColor: "#f1f5f9",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="arrow-forward" size={14} color="#334155" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* 2A. Dải 7 ngày khi xem theo TUẦN */}
        {viewMode === "week" && (
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 12 }}>
            {weekDays.map((dateObj, idx) => {
              const iso = formatISODate(dateObj);
              const isSelected = iso === selectedISO;
              const isToday = iso === todayISO;
              const hasClass = getSchedulesForDate(dateObj).length > 0;
              return (
                <Pressable
                  key={iso}
                  onPress={() => setSelectedDate(dateObj)}
                  style={{
                    flex: 1,
                    alignItems: "center",
                    paddingVertical: 8,
                    marginHorizontal: 2,
                    borderRadius: 14,
                    backgroundColor: isSelected
                      ? "#2563eb"
                      : isToday
                      ? "#eff6ff"
                      : "#f8fafc",
                    borderWidth: isToday && !isSelected ? 1 : 0,
                    borderColor: "#93c5fd",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "600",
                      color: isSelected ? "#bfdbfe" : "#64748b",
                    }}
                  >
                    {WEEKDAY_HEADERS[idx]}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "800",
                      marginTop: 2,
                      color: isSelected ? "#ffffff" : "#0f172a",
                    }}
                  >
                    {dateObj.getDate()}
                  </Text>
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      marginTop: 4,
                      backgroundColor: hasClass
                        ? isSelected
                          ? "#ffffff"
                          : "#2563eb"
                        : "transparent",
                    }}
                  />
                </Pressable>
              );
            })}
          </View>
        )}

        {/* 2B. Lưới lịch đầy đủ khi xem theo THÁNG */}
        {viewMode === "month" && (
          <View style={{ marginTop: 12 }}>
            <View style={{ flexDirection: "row", marginBottom: 4 }}>
              {WEEKDAY_HEADERS.map((h) => (
                <Text
                  key={h}
                  style={{
                    flex: 1,
                    textAlign: "center",
                    fontSize: 11,
                    fontWeight: "700",
                    color: "#64748b",
                  }}
                >
                  {h}
                </Text>
              ))}
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {monthCells.map((cell, idx) => {
                if (!cell) {
                  return <View key={`blank-${idx}`} style={{ width: "14.28%", height: 42 }} />;
                }
                const iso = formatISODate(cell);
                const isSelected = iso === selectedISO;
                const isToday = iso === todayISO;
                const count = getSchedulesForDate(cell).length;

                return (
                  <Pressable
                    key={iso}
                    onPress={() => setSelectedDate(cell)}
                    style={{
                      width: "14.28%",
                      height: 42,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <View
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: isSelected
                          ? "#2563eb"
                          : isToday
                          ? "#eff6ff"
                          : "transparent",
                        borderWidth: isToday && !isSelected ? 1 : 0,
                        borderColor: "#93c5fd",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: isSelected || isToday ? "800" : "600",
                          color: isSelected ? "#ffffff" : "#1e293b",
                        }}
                      >
                        {cell.getDate()}
                      </Text>
                      <View
                        style={{
                          width: 5,
                          height: 5,
                          borderRadius: 2.5,
                          marginTop: 1,
                          backgroundColor:
                            count > 0 ? (isSelected ? "#ffffff" : "#2563eb") : "transparent",
                        }}
                      />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </View>

      {/* 3. Thanh tóm tắt ngày đang chọn */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 4,
        }}
      >
        <Text style={{ fontSize: 13, fontWeight: "800", color: "#334155" }}>
          {WEEKDAY_HEADERS[toTimetableDay(selectedDate) - 2]} • Ngày{" "}
          {pad2(selectedDate.getDate())}/{pad2(selectedMonth)}/{selectedYear}
        </Text>
        <Text style={{ fontSize: 12, fontWeight: "700", color: "#2563eb" }}>
          {daySchedules.length} buổi học
        </Text>
      </View>

      {/* 4. Danh sách tiết học trong ngày */}
      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="small" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={daySchedules}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, paddingBottom: 96 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", justifyContent: "center", paddingVertical: 56 }}>
              <View
                style={{
                  width: 60,
                  height: 60,
                  backgroundColor: "#f1f5f9",
                  borderRadius: 30,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 12,
                }}
              >
                <Ionicons name="cafe-outline" size={30} color="#94a3b8" />
              </View>
              <Text style={{ fontSize: 15, fontWeight: "700", color: "#334155" }}>
                Không có tiết học
              </Text>
              <Text style={{ fontSize: 12, color: "#94a3b8", marginTop: 4, textAlign: "center" }}>
                {user?.role === "lecturer"
                  ? "Bạn không có lịch giảng dạy nào trong ngày này."
                  : "Bạn không có lịch học nào trong ngày này (chọn ngày có chấm xanh)."}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View
              style={{
                backgroundColor: "#ffffff",
                padding: 16,
                borderRadius: 16,
                marginBottom: 12,
                borderWidth: 1,
                borderColor: "#f1f5f9",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 8,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Ionicons name="time" size={16} color="#2563eb" />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: "#2563eb",
                      marginLeft: 6,
                    }}
                  >
                    {item.time}
                  </Text>
                </View>
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 3,
                    borderRadius: 9999,
                    backgroundColor: item.type === "online" ? "#f3e8ff" : "#d1fae5",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "700",
                      color: item.type === "online" ? "#7e22ce" : "#047857",
                    }}
                  >
                    {item.type === "online" ? "Học Trực tuyến" : "Phòng học trực tiếp"}
                  </Text>
                </View>
              </View>

              <Text style={{ fontSize: 16, fontWeight: "700", color: "#1e293b", marginBottom: 8 }}>
                {item.subjectCode ? `${item.subjectCode} - ` : ""}
                {item.subjectName}
              </Text>

              <View style={{ backgroundColor: "#f8fafc", padding: 12, borderRadius: 12 }}>
                <Text style={{ fontSize: 12, color: "#334155" }}>
                  <Text style={{ fontWeight: "600" }}>Lớp: </Text>
                  {item.classGroup}
                  {item.semesterCode ? ` • ${item.semesterCode}` : ""}
                </Text>
                <Text style={{ fontSize: 12, color: "#334155", marginTop: 2 }}>
                  <Text style={{ fontWeight: "600" }}>Phòng: </Text>
                  {item.room}
                </Text>
                <Text style={{ fontSize: 12, color: "#334155", marginTop: 2 }}>
                  <Text style={{ fontWeight: "600" }}>Giảng viên: </Text>
                  {item.lecturer}
                </Text>
              </View>

              {canManageSchedule && (
                <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 10 }}>
                  <TouchableOpacity
                    onPress={() => openFormModal(item)}
                    style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#eff6ff", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, marginRight: 8 }}
                  >
                    <Ionicons name="create-outline" size={14} color="#2563eb" />
                    <Text style={{ fontSize: 11, fontWeight: "700", color: "#2563eb", marginLeft: 4 }}>Sửa</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDeleteSlot(item)}
                    style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#fff1f2", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 }}
                  >
                    <Ionicons name="trash-outline" size={14} color="#e11d48" />
                    <Text style={{ fontSize: 11, fontWeight: "700", color: "#e11d48", marginLeft: 4 }}>Xóa</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        />
      )}

      {/* 5. Modal Chọn Nhanh Năm & 12 Tháng */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setPickerVisible(false)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.45)",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 24,
              padding: 20,
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
              Chọn Năm & Tháng xem TKB
            </Text>

            {/* Chọn Năm */}
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#64748b", marginBottom: 8 }}>
              NĂM HỌC
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 14 }}>
              {YEAR_OPTIONS.map((y) => {
                const active = pickerYear === y;
                return (
                  <TouchableOpacity
                    key={y}
                    onPress={() => setPickerYear(y)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 10,
                      marginRight: 8,
                      marginBottom: 8,
                      backgroundColor: active ? "#2563eb" : "#f1f5f9",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: active ? "#ffffff" : "#334155",
                      }}
                    >
                      {y}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Chọn Tháng */}
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#64748b", marginBottom: 8 }}>
              CHỌN THÁNG ({pickerYear})
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
              {MONTH_OPTIONS.map((m) => {
                const isCurrent = pickerYear === selectedYear && m === selectedMonth;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => handleSelectMonthYear(pickerYear, m)}
                    style={{
                      width: "23%",
                      paddingVertical: 12,
                      borderRadius: 12,
                      marginBottom: 8,
                      alignItems: "center",
                      backgroundColor: isCurrent ? "#2563eb" : "#f8fafc",
                      borderWidth: 1,
                      borderColor: isCurrent ? "#2563eb" : "#e2e8f0",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: isCurrent ? "#ffffff" : "#1e293b",
                      }}
                    >
                      Th {m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={() => setPickerVisible(false)}
              style={{
                marginTop: 8,
                paddingVertical: 12,
                borderRadius: 12,
                backgroundColor: "#f1f5f9",
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: "700", color: "#475569" }}>Đóng</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Nút Xếp lịch học cho Admin / Super Admin */}
      {canManageSchedule && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => openFormModal(null)}
          style={{
            position: "absolute",
            bottom: 24,
            right: 20,
            backgroundColor: "#0d9488",
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderRadius: 9999,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Ionicons name="add" size={20} color="#ffffff" />
          <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 4 }}>
            Xếp lịch học
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal Xếp / Sửa Lịch Học */}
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
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "86%" }}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
                {editingSlot ? "Chỉnh Sửa Buổi Học" : "Xếp Buổi Học Mới Vào Thời Khóa Biểu"}
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Học kỳ</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 10 }}>
                {semesters.map((s) => {
                  const active = newSemesterId === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setNewSemesterId(s.id)}
                      style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#0f172a" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {s.code}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Lớp học</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 10 }}>
                {classes.map((c) => {
                  const active = newClassId === c.id;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      onPress={() => setNewClassId(c.id)}
                      style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#0d9488" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {c.className}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Môn học</Text>
              <ScrollView style={{ maxHeight: 120, marginBottom: 10 }}>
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
                        borderColor: active ? "#0d9488" : "#e2e8f0",
                        backgroundColor: active ? "#f0fdfa" : "#ffffff",
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#0f766e" : "#1e293b" }}>
                        {sub.subjectCode} - {sub.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Giảng viên giảng dạy</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 10 }}>
                {lecturers.map((l) => {
                  const active = newLecturerId === l.id;
                  return (
                    <TouchableOpacity
                      key={l.id}
                      onPress={() => setNewLecturerId(l.id)}
                      style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#2563eb" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {l.displayName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Thứ trong tuần</Text>
              <View style={{ flexDirection: "row", marginBottom: 10 }}>
                {[2, 3, 4, 5, 6, 7, 8].map((d, idx) => {
                  const active = newDayOfWeek === d;
                  return (
                    <TouchableOpacity
                      key={d}
                      onPress={() => setNewDayOfWeek(d)}
                      style={{
                        flex: 1,
                        paddingVertical: 8,
                        borderRadius: 8,
                        marginRight: idx < 6 ? 4 : 0,
                        alignItems: "center",
                        backgroundColor: active ? "#0d9488" : "#f1f5f9",
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                        {WEEKDAY_HEADERS[idx]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={{ flexDirection: "row", marginBottom: 10 }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Giờ bắt đầu</Text>
                  <TextInput value={newStartTime} onChangeText={setNewStartTime} style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Giờ kết thúc</Text>
                  <TextInput value={newEndTime} onChangeText={setNewEndTime} style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
                </View>
              </View>

              <View style={{ flexDirection: "row", marginBottom: 16 }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Phòng / Link</Text>
                  <TextInput value={newRoom} onChangeText={setNewRoom} style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14 }} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Hình thức</Text>
                  <View style={{ flexDirection: "row" }}>
                    {[
                      { key: "offline", label: "Trực tiếp" },
                      { key: "online", label: "Online" },
                    ].map((t) => {
                      const active = newType === t.key;
                      return (
                        <TouchableOpacity
                          key={t.key}
                          onPress={() => setNewType(t.key)}
                          style={{
                            flex: 1,
                            paddingVertical: 11,
                            borderRadius: 10,
                            marginRight: t.key === "offline" ? 4 : 0,
                            alignItems: "center",
                            backgroundColor: active ? "#2563eb" : "#f1f5f9",
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                            {t.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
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
                  onPress={handleSaveSlot}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#0d9488", alignItems: "center" }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>
                    {editingSlot ? "Lưu thay đổi" : "Lưu buổi học"}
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
