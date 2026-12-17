import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { fetchSemesters, fetchExams } from "../services/api";

export default function ExamScheduleScreen() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";

  const [semesters, setSemesters] = useState([]);
  const [selectedSemesterId, setSelectedSemesterId] = useState("sem1");
  const [examType, setExamType] = useState("all"); // all | midterm | final
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSemesters().then((sems) => {
      setSemesters(sems);
      const current = sems.find((s) => s.isCurrent) || sems[0];
      if (current) setSelectedSemesterId(current.id);
    });
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchExams({
      studentId: isStudent ? user?.studentId || "stu1" : null,
      semesterId: selectedSemesterId,
      examType,
    })
      .then((data) => {
        if (mounted) setExams(data);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [isStudent, user?.studentId, selectedSemesterId, examType]);

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      {/* Bộ lọc Học kỳ & Loại kỳ thi */}
      <View
        style={{
          backgroundColor: "#ffffff",
          padding: 14,
          borderBottomWidth: 1,
          borderBottomColor: "#e2e8f0",
        }}
      >
        <View style={{ flexDirection: "row", marginBottom: 10 }}>
          {semesters.map((sem) => {
            const active = selectedSemesterId === sem.id;
            return (
              <TouchableOpacity
                key={sem.id}
                onPress={() => setSelectedSemesterId(sem.id)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 10,
                  marginRight: 8,
                  backgroundColor: active ? "#2563eb" : "#f1f5f9",
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: active ? "#ffffff" : "#475569",
                  }}
                >
                  {sem.code}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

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
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={exams}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 64 }}>
              <Ionicons name="calendar-clear-outline" size={40} color="#94a3b8" />
              <Text style={{ fontSize: 14, fontWeight: "700", color: "#475569", marginTop: 10 }}>
                Chưa có lịch thi trong học kỳ này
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
              </View>
            );
          }}
        />
      )}
    </View>
  );
}
