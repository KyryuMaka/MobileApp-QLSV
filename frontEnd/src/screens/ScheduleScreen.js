import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { fetchTimetable } from "../services/api";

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

export default function ScheduleScreen() {
  const { user } = useAuth();
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const [viewMode, setViewMode] = useState("week"); // "week" | "month"
  const [selectedDate, setSelectedDate] = useState(today);
  const [allSchedules, setAllSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal chọn nhanh Tháng & Năm
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerYear, setPickerYear] = useState(today.getFullYear());

  const studentId = user?.role === "student" ? user?.studentId || "stu1" : null;
  const lecturerId = user?.role === "lecturer" ? user?.lecturerId : null;

  useEffect(() => {
    let isMounted = true;
    const loadAllSchedules = async () => {
      setLoading(true);
      try {
        const data = await fetchTimetable({ studentId, lecturerId });
        if (isMounted) setAllSchedules(data);
      } catch (err) {
        console.error("Lỗi tải thời khóa biểu:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadAllSchedules();
    return () => {
      isMounted = false;
    };
  }, [studentId, lecturerId]);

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
          contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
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
    </View>
  );
}
