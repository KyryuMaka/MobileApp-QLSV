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
  fetchFinance,
  fetchSemesters,
  markTuitionReminded,
  confirmTuitionPaid,
  recordTuitionPayment,
  createTuition,
  grantScholarship,
  revokeScholarship,
  fetchStudents,
  hasPermission,
} from "../services/api";

export default function FinanceScreen({ navigation }) {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const canManageFinance = !isStudent && hasPermission(user?.role, "finance.remind");

  const [semesters, setSemesters] = useState([]);
  const [selectedSemesterId, setSelectedSemesterId] = useState("all");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal Thu học phí một phần / toàn phần
  const [payingItem, setPayingItem] = useState(null);
  const [payAmount, setPayAmount] = useState("");

  // Modal Tạo khoản thu học phí mới
  const [tuitionModalVisible, setTuitionModalVisible] = useState(false);
  const [tuiStudentId, setTuiStudentId] = useState("");
  const [tuiSemesterId, setTuiSemesterId] = useState("");
  const [tuiTotalFee, setTuiTotalFee] = useState("11500000");

  // Modal Cấp học bổng
  const [schModalVisible, setSchModalVisible] = useState(false);
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [schSemesterId, setSchSemesterId] = useState("");
  const [schName, setSchName] = useState("");
  const [schAmount, setSchAmount] = useState("10000000");

  const loadFinance = async (semIdOverride = selectedSemesterId) => {
    try {
      const [sems, rows] = await Promise.all([
        fetchSemesters(),
        fetchFinance({
          semesterId: semIdOverride,
          studentId: isStudent ? user?.studentId || "stu1" : null,
        }),
      ]);
      setSemesters(sems);
      setData(rows);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", () => loadFinance(selectedSemesterId));
    loadFinance(selectedSemesterId);
    return unsubscribe;
  }, [navigation, selectedSemesterId, isStudent, user?.studentId]);

  const q = searchQuery.trim().toLowerCase();
  const filtered = data.filter((item) => {
    const matchTab =
      tab === "unpaid"
        ? item.tuitionStatus === "unpaid"
        : tab === "scholarship"
        ? item.scholarship !== null
        : true;
    const matchSearch =
      !q ||
      (item.studentName || "").toLowerCase().includes(q) ||
      (item.studentCode || "").toLowerCase().includes(q) ||
      (item.className || "").toLowerCase().includes(q) ||
      (item.scholarship || "").toLowerCase().includes(q);
    return matchTab && matchSearch;
  });

  const handleRemindDebt = (item) => {
    Alert.alert(
      "Gửi thông báo nợ phí",
      `Gửi nhắc nhở số tiền nợ ${item.tuitionDebt.toLocaleString("vi-VN")} đ tới sinh viên ${item.studentName}?`,
      [
        { text: "Hủy" },
        {
          text: "Gửi nhắc nhở",
          onPress: async () => {
            await markTuitionReminded(item.id, user?.id);
            loadFinance();
          },
        },
      ]
    );
  };

  const handleConfirmPaid = (item) => {
    Alert.alert(
      "Xác nhận hoàn thành học phí",
      `Đánh dấu sinh viên ${item.studentName} (${item.studentCode}) đã đóng đủ ${item.totalFee.toLocaleString("vi-VN")} đ?`,
      [
        { text: "Hủy" },
        {
          text: "Xác nhận đã đóng",
          onPress: async () => {
            await confirmTuitionPaid(item.id, user?.id);
            loadFinance();
          },
        },
      ]
    );
  };

  const handleRecordPartialPayment = async () => {
    if (!payingItem) return;
    const res = await recordTuitionPayment(payingItem.id, Number(payAmount), user?.id);
    if (!res.success) {
      Alert.alert("Lỗi", res.message);
      return;
    }
    setPayingItem(null);
    loadFinance();
  };

  const openTuitionModal = async () => {
    const stus = await fetchStudents();
    setStudents(stus);
    setTuiStudentId(stus[0]?.id || "");
    const currentSem = semesters.find((s) => s.isCurrent) || semesters[0];
    setTuiSemesterId(
      selectedSemesterId !== "all" ? selectedSemesterId : currentSem?.id || "sem1"
    );
    setTuiTotalFee("11500000");
    setTuitionModalVisible(true);
  };

  const handleCreateTuition = async () => {
    const res = await createTuition({
      studentId: tuiStudentId,
      semesterId: tuiSemesterId,
      totalFee: Number(tuiTotalFee) || 0,
    });
    if (!res.success) {
      Alert.alert("Không thể tạo", res.message);
      return;
    }
    setTuitionModalVisible(false);
    loadFinance();
  };

  const openScholarshipModal = async () => {
    const stus = await fetchStudents();
    setStudents(stus);
    setSelectedStudentId(stus[0]?.id || "");
    const currentSem = semesters.find((s) => s.isCurrent) || semesters[0];
    setSchSemesterId(
      selectedSemesterId !== "all" ? selectedSemesterId : currentSem?.id || "sem1"
    );
    setSchName("");
    setSchAmount("10000000");
    setSchModalVisible(true);
  };

  const handleGrantScholarship = async () => {
    if (!selectedStudentId || !schName.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng chọn sinh viên và nhập tên học bổng.");
      return;
    }
    await grantScholarship(
      {
        studentId: selectedStudentId,
        semesterId: schSemesterId,
        name: schName,
        amount: Number(schAmount) || 0,
      },
      user?.id
    );
    setSchModalVisible(false);
    loadFinance();
  };

  const handleRevokeScholarship = (item) => {
    if (!item.scholarshipId) return;
    Alert.alert(
      "Thu hồi học bổng",
      `Thu hồi "${item.scholarship}" của sinh viên ${item.studentName}?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Thu hồi",
          style: "destructive",
          onPress: async () => {
            await revokeScholarship(item.scholarshipId, user?.id);
            loadFinance();
          },
        },
      ]
    );
  };

  return (
    <View className="flex-1 bg-slate-50">
      {/* Tìm kiếm, Lọc học kỳ & Tab Filter */}
      <View
        style={{
          padding: 12,
          backgroundColor: "#ffffff",
          borderBottomWidth: 1,
          borderBottomColor: "#e2e8f0",
        }}
      >
        {!isStudent && (
          <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#f1f5f9", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10 }}>
            <Ionicons name="search" size={16} color="#64748b" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Tìm SV, MSSV, lớp, học bổng..."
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

        {/* Bộ lọc Học kỳ */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          {[
            { id: "all", code: "Tất cả học kỳ" },
            ...semesters,
          ].map((sem) => {
            const active = selectedSemesterId === sem.id;
            return (
              <TouchableOpacity
                key={sem.id}
                onPress={() => setSelectedSemesterId(sem.id)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 10,
                  marginRight: 6,
                  backgroundColor: active ? "#0f172a" : "#f1f5f9",
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                  {sem.code}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={{ flexDirection: "row" }}>
          {[
            { key: "all", label: "Tất cả" },
            { key: "unpaid", label: "Nợ học phí" },
            { key: "scholarship", label: "Đạt học bổng" },
          ].map((t) => {
            const active = tab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                onPress={() => setTab(t.key)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 9999,
                  marginRight: 8,
                  backgroundColor: active ? "#2563eb" : "#f1f5f9",
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                  {t.label}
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
          contentContainerStyle={{ padding: 12, paddingBottom: 104 }}
          ListEmptyComponent={
            <View className="items-center py-14">
              <Text className="text-xs text-slate-400">Không có phiếu học phí phù hợp.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
              <View className="flex-row justify-between items-start">
                <View className="flex-1 pr-2">
                  <Text className="text-base font-bold text-slate-800">{item.studentName}</Text>
                  <Text className="text-xs text-slate-400">
                    {item.studentCode} • Lớp: {item.className} • {item.semesterCode}
                  </Text>
                </View>

                <View
                  className={`px-2 py-0.5 rounded-full ${
                    item.tuitionStatus === "paid" ? "bg-emerald-100" : "bg-rose-100"
                  }`}
                >
                  <Text
                    className={`text-[11px] font-bold ${
                      item.tuitionStatus === "paid" ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {item.tuitionStatus === "paid" ? "Đã nộp đủ" : "Còn nợ phí"}
                  </Text>
                </View>
              </View>

              <View className="mt-2 bg-slate-50 p-2.5 rounded-xl flex-row justify-between">
                <Text className="text-xs text-slate-600">
                  Tổng: <Text className="font-bold text-slate-800">{item.totalFee.toLocaleString("vi-VN")} đ</Text>
                </Text>
                <Text className="text-xs text-slate-600">
                  Đã nộp: <Text className="font-bold text-emerald-700">{item.paidAmount.toLocaleString("vi-VN")} đ</Text>
                </Text>
              </View>

              {item.tuitionDebt > 0 && (
                <View className="mt-2.5 bg-rose-50 p-3 rounded-xl border border-rose-100">
                  <Text className="text-xs text-rose-700">
                    Còn nợ:{" "}
                    <Text className="font-bold">
                      {item.tuitionDebt.toLocaleString("vi-VN")} đ
                    </Text>
                  </Text>
                  {item.lastRemindedAt && (
                    <Text className="text-[10px] text-rose-500 mt-0.5">
                      Đã nhắc ngày {item.lastRemindedAt}
                    </Text>
                  )}

                  {canManageFinance && (
                    <View style={{ flexDirection: "row", marginTop: 10 }}>
                      <TouchableOpacity
                        onPress={() => handleRemindDebt(item)}
                        style={{ flex: 1, backgroundColor: "#e11d48", paddingVertical: 8, borderRadius: 10, alignItems: "center", marginRight: 6 }}
                      >
                        <Text style={{ color: "#ffffff", fontSize: 11, fontWeight: "700" }}>
                          {item.lastRemindedAt ? "Nhắc lại" : "Nhắc nợ"}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          setPayingItem(item);
                          setPayAmount(String(item.tuitionDebt));
                        }}
                        style={{ flex: 1, backgroundColor: "#2563eb", paddingVertical: 8, borderRadius: 10, alignItems: "center", marginRight: 6 }}
                      >
                        <Text style={{ color: "#ffffff", fontSize: 11, fontWeight: "700" }}>
                          Thu từng phần
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleConfirmPaid(item)}
                        style={{ flex: 1, backgroundColor: "#059669", paddingVertical: 8, borderRadius: 10, alignItems: "center" }}
                      >
                        <Text style={{ color: "#ffffff", fontSize: 11, fontWeight: "700" }}>
                          Đóng đủ
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}

              {item.scholarship && (
                <View className="mt-2.5 bg-blue-50 p-2.5 rounded-xl border border-blue-100 flex-row items-center justify-between">
                  <View className="flex-row items-center flex-1 pr-2">
                    <Ionicons name="ribbon-outline" size={18} color="#2563eb" />
                    <Text className="text-xs text-blue-800 font-medium ml-2 flex-1">
                      {item.scholarship}
                      {item.scholarshipAmount > 0
                        ? ` (${item.scholarshipAmount.toLocaleString("vi-VN")} đ)`
                        : ""}
                    </Text>
                  </View>
                  {canManageFinance && (
                    <TouchableOpacity onPress={() => handleRevokeScholarship(item)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={15} color="#e11d48" />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          )}
        />
      )}

      {canManageFinance && (
        <View style={{ position: "absolute", bottom: 20, right: 16, flexDirection: "row" }}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={openTuitionModal}
            style={{
              backgroundColor: "#0f172a",
              paddingHorizontal: 14,
              paddingVertical: 13,
              borderRadius: 9999,
              flexDirection: "row",
              alignItems: "center",
              marginRight: 8,
            }}
          >
            <Ionicons name="add" size={18} color="#ffffff" />
            <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 4 }}>
              Tạo học phí
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={openScholarshipModal}
            style={{
              backgroundColor: "#2563eb",
              paddingHorizontal: 14,
              paddingVertical: 13,
              borderRadius: 9999,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <Ionicons name="ribbon" size={16} color="#ffffff" />
            <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 5 }}>
              Cấp học bổng
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Modal Thu học phí từng phần */}
      <Modal
        visible={Boolean(payingItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setPayingItem(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 20 }}
        >
          <View style={{ backgroundColor: "#ffffff", borderRadius: 24, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 4 }}>
              Ghi Nhận Đóng Học Phí
            </Text>
            <Text style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
              {payingItem?.studentName} • Còn nợ: {payingItem?.tuitionDebt?.toLocaleString("vi-VN")} đ
            </Text>
            <TextInput
              value={payAmount}
              onChangeText={setPayAmount}
              keyboardType="numeric"
              placeholder="Nhập số tiền thực nộp (VNĐ)"
              style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 15, marginBottom: 16 }}
            />
            <View style={{ flexDirection: "row" }}>
              <TouchableOpacity
                onPress={() => setPayingItem(null)}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
              >
                <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleRecordPartialPayment}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#2563eb", alignItems: "center" }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>Ghi nhận thu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Tạo phiếu học phí */}
      <Modal
        visible={tuitionModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTuitionModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "82%" }}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
                Tạo Khoản Thu Học Phí Mới
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Học kỳ</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {semesters.map((s) => {
                  const active = tuiSemesterId === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setTuiSemesterId(s.id)}
                      style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#0f172a" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>{s.code}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Sinh viên</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {students.map((s) => {
                  const active = tuiStudentId === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setTuiStudentId(s.id)}
                      style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#2563eb" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {s.studentCode} - {s.fullName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Tổng học phí (VNĐ)</Text>
              <TextInput value={tuiTotalFee} onChangeText={setTuiTotalFee} keyboardType="numeric" style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 10, fontSize: 14, marginBottom: 16 }} />

              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity onPress={() => setTuitionModalVisible(false)} style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}>
                  <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleCreateTuition} style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#0f172a", alignItems: "center" }}>
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>Tạo phiếu</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Cấp học bổng */}
      <Modal
        visible={schModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSchModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "82%" }}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
                Cấp Học Bổng Cho Sinh Viên
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>Học kỳ</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {semesters.map((s) => {
                  const active = schSemesterId === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setSchSemesterId(s.id)}
                      style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#0f172a" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>{s.code}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Chọn sinh viên
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {students.map((s) => {
                  const active = selectedStudentId === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setSelectedStudentId(s.id)}
                      style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, marginRight: 6, marginBottom: 6, backgroundColor: active ? "#2563eb" : "#f1f5f9" }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#334155" }}>
                        {s.studentCode} - {s.fullName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Tên học bổng
              </Text>
              <TextInput
                value={schName}
                onChangeText={setSchName}
                placeholder="VD: Học bổng Khuyến khích Giỏi (100% học phí)"
                style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 12 }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Giá trị (VNĐ)
              </Text>
              <TextInput
                value={schAmount}
                onChangeText={setSchAmount}
                keyboardType="numeric"
                placeholder="10000000"
                style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 16 }}
              />

              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity
                  onPress={() => setSchModalVisible(false)}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
                >
                  <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleGrantScholarship}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#2563eb", alignItems: "center" }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>Lưu học bổng</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
