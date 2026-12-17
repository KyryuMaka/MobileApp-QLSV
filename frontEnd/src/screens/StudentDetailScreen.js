import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import TextInput from "../components/AppTextInput";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import BarcodeView from "../components/BarcodeView";
import { promptPickStudentPhoto } from "../utils/studentPhotoPicker";
import {
  fetchStudentById,
  fetchSubjects,
  fetchSemesters,
  addOrUpdateGrade,
  deleteGrade,
  updateGraduationStandard,
  resetStudentPassword,
  uploadStudentAvatar,
  hasPermission,
} from "../services/api";

const STANDARD_CATEGORY_ICON = {
  english: "language",
  it: "laptop",
  defense: "shield-checkmark",
  pe: "fitness",
};

const formatDateVN = (iso) => {
  if (!iso) return "Chưa cập nhật";
  const parts = String(iso).slice(0, 10).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
};

export default function StudentDetailScreen({ route, navigation }) {
  const { user, updateUser } = useAuth();
  const initialStudent = route.params?.student || null;
  const studentId = route.params?.studentId || initialStudent?.id || user?.studentId;

  const [student, setStudent] = useState(initialStudent);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [loading, setLoading] = useState(!initialStudent);
  const [activeTab, setActiveTab] = useState("grades");

  // State cho Modal Nhập / Sửa / Xóa điểm (Admin & Giảng viên)
  const [gradeModalVisible, setGradeModalVisible] = useState(false);
  const [editingGrade, setEditingGrade] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [selectedSemesterId, setSelectedSemesterId] = useState("");
  const [scoreInput, setScoreInput] = useState("");

  // State cho Modal Cập nhật Chuẩn Đầu Ra (trạng thái & chi tiết chứng chỉ)
  const [editingStandard, setEditingStandard] = useState(null);
  const [stdStatus, setStdStatus] = useState("passed");
  const [stdDetail, setStdDetail] = useState("");

  const canEditGrades = hasPermission(user?.role, "grade.edit");
  const canEditStudent = hasPermission(user?.role, "student.edit");
  const canResetStudentPassword =
    user?.role !== "student" && hasPermission(user?.role, "student.reset_password");
  const canUploadStudentAvatar =
    hasPermission(user?.role, "student.upload_avatar") &&
    (user?.role !== "student" || user?.studentId === studentId);

  const loadStudent = async () => {
    if (!studentId) return;
    try {
      const fresh = await fetchStudentById(studentId);
      if (fresh) setStudent(fresh);
    } catch (err) {
      console.error("Lỗi tải chi tiết sinh viên:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadStudent();
    });
    return unsubscribe;
  }, [navigation, studentId]);

  const openGradeModal = async (existingGrade = null) => {
    const [subs, sems] = await Promise.all([fetchSubjects(), fetchSemesters()]);
    setSubjects(subs);
    setSemesters(sems);
    setEditingGrade(existingGrade);
    setSelectedSubjectId(existingGrade?.subjectId || subs[0]?.id || "");
    setSelectedSemesterId(
      existingGrade?.semesterId || sems.find((s) => s.isCurrent)?.id || sems[0]?.id || ""
    );
    setScoreInput(existingGrade ? String(existingGrade.score) : "");
    setGradeModalVisible(true);
  };

  const handleSaveGrade = async () => {
    const parsed = Number(scoreInput);
    if (!selectedSubjectId || Number.isNaN(parsed) || parsed < 0 || parsed > 10) {
      Alert.alert("Lỗi", "Vui lòng chọn môn học và nhập điểm hợp lệ từ 0 đến 10.");
      return;
    }
    const updated = await addOrUpdateGrade({
      studentId: student.id,
      subjectId: selectedSubjectId,
      semesterId: selectedSemesterId,
      score: parsed,
    });
    setStudent(updated);
    setGradeModalVisible(false);
  };

  const handleDeleteGrade = () => {
    if (!editingGrade) return;
    Alert.alert(
      "Xác nhận xóa điểm",
      `Xóa điểm môn "${editingGrade.subject}" (${editingGrade.semesterCode}) của ${student.fullName}?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa điểm",
          style: "destructive",
          onPress: async () => {
            const updated = await deleteGrade(editingGrade.id);
            if (updated) setStudent(updated);
            setGradeModalVisible(false);
          },
        },
      ]
    );
  };

  const openStandardModal = (item) => {
    if (!canEditGrades) return;
    setEditingStandard(item);
    setStdStatus(item.status || "pending");
    setStdDetail(item.detail || "");
  };

  const handleSaveStandard = async () => {
    if (!editingStandard) return;
    const updated = await updateGraduationStandard(editingStandard.id, {
      status: stdStatus,
      detail: stdDetail,
    });
    if (updated) setStudent(updated);
    setEditingStandard(null);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#f8fafc" }}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!student) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#f8fafc" }}>
        <Text style={{ color: "#64748b" }}>Không tìm thấy thông tin sinh viên.</Text>
      </View>
    );
  }

  const grades = student.grades || [];
  const totalCredits = grades.reduce((sum, g) => sum + (Number(g.credits) || 0), 0);
  const totalWeightedScore = grades.reduce(
    (sum, g) => sum + (Number(g.score) || 0) * (Number(g.credits) || 0),
    0
  );
  const gpa10 = totalCredits > 0 ? (totalWeightedScore / totalCredits).toFixed(2) : "0.00";
  const gpa4 = totalCredits > 0 ? ((Number(gpa10) / 10) * 4).toFixed(2) : "0.00";
  const standards = student.graduationStandards || [];

  const handleCall = () => {
    if (student.phone) Linking.openURL(`tel:${student.phone}`);
  };

  const handleEmail = () => {
    if (student.email) Linking.openURL(`mailto:${student.email}`);
  };

  const handleEditStudent = () => {
    navigation.navigate("StudentForm", { mode: "edit", student });
  };

  const handleUploadStudentAvatar = () => {
    if (!canUploadStudentAvatar || !student?.id || uploadingAvatar) return;
    promptPickStudentPhoto(async (asset) => {
      if (!asset?.base64) {
        Alert.alert("Lỗi ảnh", "Không đọc được dữ liệu ảnh. Vui lòng thử ảnh khác.");
        return;
      }
      setUploadingAvatar(true);
      try {
        const res = await uploadStudentAvatar(student.id, {
          imageBase64: asset.base64,
          mimeType: asset.mimeType || "image/jpeg",
        });
        if (!res.success) {
          Alert.alert("Không thể tải ảnh", res.message);
          return;
        }
        if (res.student) {
          setStudent(res.student);
        } else if (res.avatar) {
          setStudent((prev) => (prev ? { ...prev, avatar: res.avatar } : prev));
        }
        if (user?.role === "student" && user?.studentId === student.id && res.avatar) {
          updateUser({ avatar: res.avatar });
        }
        Alert.alert("Thành công", res.message || "Đã cập nhật ảnh sinh viên!");
      } finally {
        setUploadingAvatar(false);
      }
    });
  };

  const handleResetStudentPassword = () => {
    Alert.alert(
      "Reset mật khẩu sinh viên",
      `Đặt lại mật khẩu tài khoản "@${student.accountUsername || student.studentCode}" của ${student.fullName} về MSSV "${student.studentCode}"?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Reset mật khẩu",
          onPress: async () => {
            const res = await resetStudentPassword(student.id);
            if (!res.success) {
              Alert.alert("Không thể reset", res.message);
              return;
            }
            Alert.alert(
              "Thành công",
              res.message || `Mật khẩu của ${student.studentCode} đã đặt về MSSV "${student.studentCode}".`
            );
          },
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      {/* 1. Thanh Mini Header Sinh viên & Nút Chỉnh Sửa cho Admin */}
      <View style={{ backgroundColor: "#ffffff", paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: "#f1f5f9" }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1, paddingRight: 10 }}>
            <TouchableOpacity
              activeOpacity={canUploadStudentAvatar ? 0.8 : 1}
              disabled={!canUploadStudentAvatar || uploadingAvatar}
              onPress={handleUploadStudentAvatar}
              style={{ position: "relative", marginRight: 12 }}
            >
              <Image
                source={{
                  uri:
                    student.avatar ||
                    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
                }}
                style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "#e2e8f0" }}
              />
              {canUploadStudentAvatar && (
                <View
                  style={{
                    position: "absolute",
                    right: -2,
                    bottom: -2,
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    backgroundColor: "#2563eb",
                    borderWidth: 2,
                    borderColor: "#ffffff",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {uploadingAvatar ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Ionicons name="camera" size={11} color="#ffffff" />
                  )}
                </View>
              )}
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: "800", color: "#0f172a" }}>
                {student.fullName}
              </Text>
              <Text style={{ fontSize: 12, color: "#2563eb", fontWeight: "700", marginTop: 2 }}>
                {student.studentCode} • Lớp: {student.className}
              </Text>
              <Text style={{ fontSize: 11, color: "#64748b", marginTop: 1 }}>
                {student.major}
              </Text>
            </View>
          </View>

          {canEditStudent && (
            <TouchableOpacity
              onPress={handleEditStudent}
              activeOpacity={0.8}
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#eff6ff",
                borderWidth: 1,
                borderColor: "#bfdbfe",
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 12,
              }}
            >
              <Ionicons name="create-outline" size={16} color="#2563eb" />
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#2563eb", marginLeft: 4 }}>
                Sửa
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 2. Tabs chuyển đổi con */}
        <View style={{ flexDirection: "row", marginTop: 14, backgroundColor: "#f1f5f9", borderRadius: 12, padding: 4 }}>
          {[
            { key: "grades", label: "Bảng Điểm", icon: "school-outline" },
            { key: "profile", label: "Hồ Sơ", icon: "person-outline" },
            { key: "standards", label: "Chuẩn Đầu Ra", icon: "ribbon-outline" },
          ].map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.7}
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: isActive ? "#ffffff" : "transparent",
                }}
              >
                <Ionicons
                  name={tab.icon}
                  size={14}
                  color={isActive ? "#2563eb" : "#64748b"}
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: isActive ? "700" : "500",
                    color: isActive ? "#2563eb" : "#64748b",
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 3. Nội dung theo Tab được chọn */}
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}
      >
        {/* TAB 1: BẢNG ĐIỂM HỌC TẬP */}
        {activeTab === "grades" && (
          <View>
            <View style={{ flexDirection: "row", marginBottom: 16 }}>
              <View style={{ flex: 1, backgroundColor: "#ffffff", padding: 14, borderRadius: 16, borderWidth: 1, borderColor: "#e2e8f0", marginRight: 10 }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>
                  GPA Hệ 10
                </Text>
                <Text style={{ fontSize: 24, fontWeight: "900", color: "#2563eb", marginTop: 4 }}>
                  {gpa10}
                </Text>
                <Text style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                  Tổng: {totalCredits} tín chỉ
                </Text>
              </View>

              <View style={{ flex: 1, backgroundColor: "#ffffff", padding: 14, borderRadius: 16, borderWidth: 1, borderColor: "#e2e8f0" }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>
                  GPA Hệ 4
                </Text>
                <Text style={{ fontSize: 24, fontWeight: "900", color: "#059669", marginTop: 4 }}>
                  {gpa4}
                </Text>
                <Text style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                  Xếp loại: {Number(gpa4) >= 3.2 ? "Giỏi" : Number(gpa4) >= 2.5 ? "Khá" : "Trung bình"}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <Text style={{ fontSize: 13, fontWeight: "700", color: "#475569", textTransform: "uppercase", letterSpacing: 0.5 }}>
                Kết quả học phần chi tiết
              </Text>
              {canEditGrades && (
                <TouchableOpacity
                  onPress={() => openGradeModal(null)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#2563eb",
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 10,
                  }}
                >
                  <Ionicons name="add" size={14} color="#ffffff" />
                  <Text style={{ fontSize: 11, fontWeight: "700", color: "#ffffff", marginLeft: 3 }}>
                    Nhập điểm
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {grades.length === 0 ? (
              <View style={{ backgroundColor: "#ffffff", padding: 24, borderRadius: 16, alignItems: "center" }}>
                <Text style={{ color: "#94a3b8", fontSize: 13 }}>Chưa có dữ liệu bảng điểm</Text>
              </View>
            ) : (
              grades.map((item, idx) => (
                <TouchableOpacity
                  key={item.id || idx}
                  disabled={!canEditGrades}
                  activeOpacity={0.75}
                  onPress={() => openGradeModal(item)}
                  style={{
                    backgroundColor: "#ffffff",
                    padding: 14,
                    borderRadius: 16,
                    marginBottom: 10,
                    borderWidth: 1,
                    borderColor: "#f1f5f9",
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: "#1e293b" }}>
                      {item.subject || item.subjectName}
                    </Text>
                    <Text style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                      {item.subjectCode ? `${item.subjectCode} • ` : ""}
                      {item.credits} tín chỉ • {item.semesterCode || item.semester}
                    </Text>
                  </View>

                  <View style={{ alignItems: "flex-end" }}>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "800",
                        color: Number(item.score) >= 5 ? "#059669" : "#e11d48",
                      }}
                    >
                      {item.score}
                    </Text>
                    <Text style={{ fontSize: 11, fontWeight: "600", color: "#94a3b8", marginTop: 1 }}>
                      {Number(item.score) >= 8.5
                        ? "A"
                        : Number(item.score) >= 7.0
                        ? "B"
                        : Number(item.score) >= 5.5
                        ? "C"
                        : Number(item.score) >= 5.0
                        ? "D"
                        : "F"}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {/* TAB 2: THÔNG TIN HỒ SƠ CHI TIẾT */}
        {activeTab === "profile" && (
          <View>
            <View style={{ backgroundColor: "#ffffff", padding: 16, borderRadius: 20, borderWidth: 1, borderColor: "#e2e8f0", marginBottom: 14 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: "#0f172a" }}>
                  Thông tin cá nhân & Liên lạc
                </Text>
                {canEditStudent && (
                  <TouchableOpacity onPress={handleEditStudent} style={{ flexDirection: "row", alignItems: "center" }}>
                    <Ionicons name="pencil" size={14} color="#2563eb" />
                    <Text style={{ fontSize: 12, color: "#2563eb", fontWeight: "600", marginLeft: 4 }}>
                      Chỉnh sửa
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Giới tính</Text>
                <Text style={{ fontSize: 13, fontWeight: "600", color: "#1e293b", marginTop: 2 }}>
                  {student.gender || "Chưa cập nhật"}
                </Text>
              </View>

              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Ngày sinh</Text>
                <Text style={{ fontSize: 13, fontWeight: "600", color: "#1e293b", marginTop: 2 }}>
                  {formatDateVN(student.dob)}
                </Text>
              </View>

              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Địa chỉ</Text>
                <Text style={{ fontSize: 13, fontWeight: "600", color: "#1e293b", marginTop: 2 }}>
                  {student.address || "Chưa cập nhật"}
                </Text>
              </View>

              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Số điện thoại</Text>
                <TouchableOpacity onPress={handleCall} style={{ flexDirection: "row", alignItems: "center", marginTop: 2 }}>
                  <Ionicons name="call-outline" size={14} color="#2563eb" style={{ marginRight: 6 }} />
                  <Text style={{ fontSize: 13, fontWeight: "600", color: "#2563eb" }}>
                    {student.phone || "Chưa cập nhật"}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Email sinh viên</Text>
                <TouchableOpacity onPress={handleEmail} style={{ flexDirection: "row", alignItems: "center", marginTop: 2 }}>
                  <Ionicons name="mail-outline" size={14} color="#2563eb" style={{ marginRight: 6 }} />
                  <Text style={{ fontSize: 13, fontWeight: "600", color: "#2563eb" }}>
                    {student.email || "Chưa cập nhật"}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Cố vấn học tập (CVHT)</Text>
                <Text style={{ fontSize: 13, fontWeight: "600", color: "#1e293b", marginTop: 2 }}>
                  {student.advisorName || "Chưa phân công"}
                </Text>
              </View>

              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Khóa tuyển sinh</Text>
                <Text style={{ fontSize: 13, fontWeight: "600", color: "#1e293b", marginTop: 2 }}>
                  {student.courseYear}
                </Text>
              </View>

              <View>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Tình trạng học vụ</Text>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    marginTop: 2,
                    color:
                      student.status === "active"
                        ? "#059669"
                        : student.status === "graduated"
                        ? "#2563eb"
                        : "#d97706",
                  }}
                >
                  {student.status === "active"
                    ? "Đang theo học"
                    : student.status === "graduated"
                    ? "Đã tốt nghiệp"
                    : "Bảo lưu / Nghỉ học tạm thời"}
                </Text>
              </View>

              {canResetStudentPassword && (
                <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: "#f1f5f9" }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                    <Text style={{ fontSize: 11, color: "#64748b" }}>
                      Tài khoản đăng nhập: <Text style={{ fontWeight: "700", color: "#0f172a" }}>@{student.accountUsername || student.studentCode}</Text>
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleResetStudentPassword}
                    style={{
                      backgroundColor: "#fffbeb",
                      borderWidth: 1,
                      borderColor: "#fcd34d",
                      paddingVertical: 11,
                      borderRadius: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons name="key-outline" size={16} color="#b45309" />
                    <Text style={{ fontSize: 12, fontWeight: "700", color: "#b45309", marginLeft: 6 }}>
                      Reset mật khẩu sinh viên về MSSV ({student.studentCode})
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Mã Barcode Thẻ */}
            <View style={{ backgroundColor: "#ffffff", padding: 16, borderRadius: 20, borderWidth: 1, borderColor: "#e2e8f0", alignItems: "center" }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#64748b", marginBottom: 8, textTransform: "uppercase" }}>
                Mã vạch định danh sinh viên
              </Text>
              <BarcodeView value={student.studentCode} height={45} narrowWidth={1.8} wideWidth={4.5} />
            </View>
          </View>
        )}

        {/* TAB 3: CHUẨN ĐẦU RA TỐT NGHIỆP (TỪ BẢNG graduationStandards) */}
        {activeTab === "standards" && (
          <View>
            {canEditGrades && (
              <View
                style={{
                  backgroundColor: "#eff6ff",
                  borderWidth: 1,
                  borderColor: "#bfdbfe",
                  borderRadius: 12,
                  padding: 10,
                  marginBottom: 12,
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <Ionicons name="create-outline" size={16} color="#2563eb" />
                <Text style={{ fontSize: 12, color: "#1d4ed8", fontWeight: "600", marginLeft: 8, flex: 1 }}>
                  Chạm vào từng tiêu chí bên dưới để cập nhật trạng thái ĐẠT/CHƯA và tên chứng chỉ.
                </Text>
              </View>
            )}

            {standards.length === 0 ? (
              <View style={{ backgroundColor: "#ffffff", padding: 24, borderRadius: 16, alignItems: "center" }}>
                <Text style={{ color: "#94a3b8", fontSize: 13 }}>
                  Chưa có dữ liệu chuẩn đầu ra cho sinh viên này.
                </Text>
              </View>
            ) : (
              standards.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  disabled={!canEditGrades}
                  activeOpacity={0.75}
                  onPress={() => openStandardModal(item)}
                  style={{
                    backgroundColor: "#ffffff",
                    padding: 16,
                    borderRadius: 18,
                    marginBottom: 10,
                    borderWidth: 1,
                    borderColor: "#f1f5f9",
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      backgroundColor: item.status === "passed" ? "#ecfdf5" : "#fffbeb",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 12,
                    }}
                  >
                    <Ionicons
                      name={STANDARD_CATEGORY_ICON[item.category] || "ribbon"}
                      size={20}
                      color={item.status === "passed" ? "#059669" : "#d97706"}
                    />
                  </View>

                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: "#1e293b" }}>
                      {item.title}
                    </Text>
                    <Text style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                      {item.detail}
                    </Text>
                  </View>

                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 8,
                        backgroundColor: item.status === "passed" ? "#d1fae5" : "#fef3c7",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: "700",
                          color: item.status === "passed" ? "#047857" : "#b45309",
                        }}
                      >
                        {item.status === "passed" ? "ĐẠT" : "CHƯA"}
                      </Text>
                    </View>
                    {canEditGrades && (
                      <Ionicons name="create-outline" size={16} color="#94a3b8" style={{ marginLeft: 8 }} />
                    )}
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Modal Nhập / Sửa Điểm Học Phần */}
      <Modal
        visible={gradeModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setGradeModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "82%" }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
              Nhập / Cập nhật điểm học phần
            </Text>

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Chọn học kỳ
            </Text>
            <View style={{ flexDirection: "row", marginBottom: 12 }}>
              {semesters.map((sem) => (
                <TouchableOpacity
                  key={sem.id}
                  onPress={() => setSelectedSemesterId(sem.id)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 10,
                    marginRight: 8,
                    backgroundColor: selectedSemesterId === sem.id ? "#2563eb" : "#f1f5f9",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: selectedSemesterId === sem.id ? "#ffffff" : "#475569",
                    }}
                  >
                    {sem.code}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Chọn môn học
            </Text>
            <ScrollView style={{ maxHeight: 170, marginBottom: 12 }} keyboardShouldPersistTaps="handled">
              {subjects.map((sub) => {
                const active = selectedSubjectId === sub.id;
                return (
                  <TouchableOpacity
                    key={sub.id}
                    onPress={() => setSelectedSubjectId(sub.id)}
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      marginBottom: 6,
                      borderWidth: 1,
                      borderColor: active ? "#2563eb" : "#e2e8f0",
                      backgroundColor: active ? "#eff6ff" : "#ffffff",
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "700", color: active ? "#1d4ed8" : "#1e293b" }}>
                      {sub.subjectCode} - {sub.name} ({sub.credits} TC)
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Điểm hệ 10 (0 - 10)
            </Text>
            <TextInput
              value={scoreInput}
              onChangeText={setScoreInput}
              keyboardType="decimal-pad"
              placeholder="VD: 8.5"
              style={{
                borderWidth: 1,
                borderColor: "#cbd5e1",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                marginBottom: 16,
              }}
            />

            <View style={{ flexDirection: "row" }}>
              <TouchableOpacity
                onPress={() => setGradeModalVisible(false)}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
              >
                <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
              </TouchableOpacity>
              {editingGrade && (
                <TouchableOpacity
                  onPress={handleDeleteGrade}
                  style={{ paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, backgroundColor: "#fff1f2", borderWidth: 1, borderColor: "#fecdd3", alignItems: "center", marginRight: 8 }}
                >
                  <Text style={{ fontWeight: "700", color: "#e11d48" }}>Xóa</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={handleSaveGrade}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#2563eb", alignItems: "center" }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>Lưu điểm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Cập nhật Chuẩn Đầu Ra */}
      <Modal
        visible={Boolean(editingStandard)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingStandard(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 20 }}
        >
          <View style={{ backgroundColor: "#ffffff", borderRadius: 24, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 4 }}>
              Cập Nhật Chuẩn Đầu Ra
            </Text>
            <Text style={{ fontSize: 12, color: "#64748b", marginBottom: 14 }}>
              {editingStandard?.title} • {student.fullName}
            </Text>

            <View style={{ flexDirection: "row", marginBottom: 12 }}>
              {[
                { key: "passed", label: "ĐẠT CHUẨN" },
                { key: "pending", label: "CHƯA ĐẠT" },
              ].map((st) => {
                const active = stdStatus === st.key;
                return (
                  <TouchableOpacity
                    key={st.key}
                    onPress={() => setStdStatus(st.key)}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      borderRadius: 10,
                      marginRight: st.key === "passed" ? 8 : 0,
                      alignItems: "center",
                      backgroundColor: active ? (st.key === "passed" ? "#059669" : "#d97706") : "#f1f5f9",
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "800", color: active ? "#ffffff" : "#475569" }}>
                      {st.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Chi tiết chứng chỉ / kết quả
            </Text>
            <TextInput
              value={stdDetail}
              onChangeText={setStdDetail}
              placeholder="VD: TOEIC 650 (Đã nộp bản công chứng)"
              style={{
                borderWidth: 1,
                borderColor: "#cbd5e1",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                marginBottom: 16,
              }}
            />

            <View style={{ flexDirection: "row" }}>
              <TouchableOpacity
                onPress={() => setEditingStandard(null)}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
              >
                <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveStandard}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#2563eb", alignItems: "center" }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>Lưu cập nhật</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
