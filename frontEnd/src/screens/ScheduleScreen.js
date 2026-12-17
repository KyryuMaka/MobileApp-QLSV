import React, { useState, useEffect } from "react";
import { View, Text, FlatList, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { fetchTimetable } from "../services/api";

const DAYS_OF_WEEK = [
  { day: 2, label: "Thứ 2", short: "T2" },
  { day: 3, label: "Thứ 3", short: "T3" },
  { day: 4, label: "Thứ 4", short: "T4" },
  { day: 5, label: "Thứ 5", short: "T5" },
  { day: 6, label: "Thứ 6", short: "T6" },
  { day: 7, label: "Thứ 7", short: "T7" },
  { day: 8, label: "Chủ Nhật", short: "CN" },
];

export default function ScheduleScreen() {
  const { user } = useAuth();
  const [selectedDay, setSelectedDay] = useState(2);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(false);

  const studentId = user?.role === "student" ? user?.studentId || "stu1" : null;
  const lecturerId = user?.role === "lecturer" ? user?.lecturerId : null;

  useEffect(() => {
    let isMounted = true;
    const loadSchedule = async () => {
      setLoading(true);
      try {
        const data = await fetchTimetable({
          studentId,
          lecturerId,
          dayOfWeek: selectedDay,
        });
        if (isMounted) setSchedules(data);
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadSchedule();
    return () => {
      isMounted = false;
    };
  }, [selectedDay, studentId, lecturerId]);

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      {/* Selector chọn thứ */}
      <View style={{ backgroundColor: "#ffffff", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#e2e8f0" }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12 }}>
          {DAYS_OF_WEEK.map((item) => {
            const isActive = selectedDay === item.day;
            return (
              <Pressable
                key={`day-${item.day}`}
                onPress={() => setSelectedDay(item.day)}
                style={{
                  alignItems: "center",
                  justifyContent: "center",
                  paddingVertical: 8,
                  paddingHorizontal: 16,
                  borderRadius: 16,
                  marginRight: 10,
                  minWidth: 62,
                  backgroundColor: isActive ? "#2563eb" : "#f1f5f9",
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "600", color: isActive ? "#bfdbfe" : "#64748b" }}>
                  {item.short}
                </Text>
                <Text style={{ fontSize: 14, fontWeight: "700", marginTop: 2, color: isActive ? "#ffffff" : "#1e293b" }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Danh sách hoặc Vòng xoay */}
      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="small" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={schedules}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", justifyContent: "center", paddingVertical: 80 }}>
              <View style={{ width: 64, height: 64, backgroundColor: "#f1f5f9", borderRadius: 32, alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
                <Ionicons name="cafe-outline" size={32} color="#94a3b8" />
              </View>
              <Text style={{ fontSize: 16, fontWeight: "700", color: "#334155" }}>Không có tiết học</Text>
              <Text style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>
                {user?.role === "lecturer"
                  ? "Bạn không có lịch giảng dạy nào trong ngày này."
                  : "Không có lịch học nào trong ngày này."}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={{ backgroundColor: "#ffffff", padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: "#f1f5f9" }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Ionicons name="time" size={16} color="#2563eb" />
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#2563eb", marginLeft: 6 }}>{item.time}</Text>
                </View>
                <View style={{ paddingHorizontal: 10, paddingVertical: 2, borderRadius: 9999, backgroundColor: item.type === "online" ? "#f3e8ff" : "#d1fae5" }}>
                  <Text style={{ fontSize: 10, fontWeight: "700", color: item.type === "online" ? "#7e22ce" : "#047857" }}>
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
                  <Text style={{ fontWeight: "600" }}>Lớp: </Text>{item.classGroup}
                </Text>
                <Text style={{ fontSize: 12, color: "#334155", marginTop: 2 }}>
                  <Text style={{ fontWeight: "600" }}>Phòng: </Text>{item.room}
                </Text>
                <Text style={{ fontSize: 12, color: "#334155", marginTop: 2 }}>
                  <Text style={{ fontWeight: "600" }}>Giảng viên: </Text>{item.lecturer}
                </Text>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}
