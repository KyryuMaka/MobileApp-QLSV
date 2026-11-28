import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import BarcodeView from "../components/BarcodeView";

export default function StudentDetailScreen({ route, navigation }) {
  const { user } = useAuth();
  const student = route.params?.student;

  // Quản lý tab nội bộ màn hình chi tiết: 'profile' | 'grades' | 'standards'
  const [activeTab, setActiveTab] = useState("grades");

  if (!student) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#f8fafc" }}>
        <Text style={{ color: "#64748b" }}>Không tìm thấy thông tin sinh viên.</Text>
      </View>
    );
  }

  // Tính GPA thang điểm 10 & 4
  const grades = student.grades || [];
  const totalCredits = grades.reduce((sum, g) => sum + (Number(g.credits) || 0), 0);
  const totalWeightedScore = grades.reduce(
    (sum, g) => sum + (Number(g.score) || 0) * (Number(g.credits) || 0),
    0
  );
  const gpa10 = totalCredits > 0 ? (totalWeightedScore / totalCredits).toFixed(2) : "0.00";
  const gpa4 = totalCredits > 0 ? ((Number(gpa10) / 10) * 4).toFixed(2) : "0.00";

  const handleCall = () => {
    if (student.phone) Linking.openURL(`tel:${student.phone}`);
  };

  const handleEmail = () => {
    if (student.email) Linking.openURL(`mailto:${student.email}`);
  };

  // Hàm chuyển sang màn hình Sửa sinh viên
  const handleEditStudent = () => {
    navigation.navigate("StudentForm", { mode: "edit", student });
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      {/* 1. Thanh Mini Header Sinh viên & Nút Chỉnh Sửa cho Admin */}
      <View style={{ backgroundColor: "#ffffff", paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: "#f1f5f9" }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1, paddingRight: 10 }}>
            <Image
              source={{
                uri:
                  student.avatar ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
              }}
              style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "#e2e8f0", marginRight: 12 }}
            />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: "800", color: "#0f172a" }}>
                {student.fullName}
              </Text>
              <Text style={{ fontSize: 12, color: "#2563eb", fontWeight: "700", marginTop: 2 }}>
                {student.studentCode} • Lớp: {student.className || "20DTH01"}
              </Text>
              <Text style={{ fontSize: 11, color: "#64748b", marginTop: 1 }}>
                {student.major}
              </Text>
            </View>
          </View>

          {/* NÚT SỬA HỒ SƠ - CHỈ HIỂN THỊ VỚI ROLE ADMIN */}
          {user?.role === "admin" && (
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
            {/* Box Tóm tắt GPA */}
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

            {/* Danh sách các môn học */}
            <Text style={{ fontSize: 13, fontWeight: "700", color: "#475569", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 10 }}>
              Kết quả học phần chi tiết
            </Text>

            {grades.length === 0 ? (
              <View style={{ backgroundColor: "#ffffff", padding: 24, borderRadius: 16, alignItems: "center" }}>
                <Text style={{ color: "#94a3b8", fontSize: 13 }}>Chưa có dữ liệu bảng điểm</Text>
              </View>
            ) : (
              grades.map((item, idx) => (
                <View
                  key={item.id || idx}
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
                      {item.subject}
                    </Text>
                    <Text style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                      {item.credits} tín chỉ • Học kỳ {item.semester || 1}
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
                      {Number(item.score) >= 8.5 ? "A" : Number(item.score) >= 7.0 ? "B" : Number(item.score) >= 5.5 ? "C" : Number(item.score) >= 5.0 ? "D" : "F"}
                    </Text>
                  </View>
                </View>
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
                {user?.role === "admin" && (
                  <TouchableOpacity onPress={handleEditStudent} style={{ flexDirection: "row", alignItems: "center" }}>
                    <Ionicons name="pencil" size={14} color="#2563eb" />
                    <Text style={{ fontSize: 12, color: "#2563eb", fontWeight: "600", marginLeft: 4 }}>
                      Chỉnh sửa
                    </Text>
                  </TouchableOpacity>
                )}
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
                <Text style={{ fontSize: 11, color: "#64748b" }}>Khóa tuyển sinh</Text>
                <Text style={{ fontSize: 13, fontWeight: "600", color: "#1e293b", marginTop: 2 }}>
                  {student.courseYear || "K20 (2022 - 2026)"}
                </Text>
              </View>

              <View>
                <Text style={{ fontSize: 11, color: "#64748b" }}>Tình trạng học vụ</Text>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    marginTop: 2,
                    color: student.status === "active" ? "#059669" : "#d97706",
                  }}
                >
                  {student.status === "active" ? "Đang theo học" : "Bảo lưu / Nghỉ học tạm thời"}
                </Text>
              </View>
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

        {/* TAB 3: CHUẨN ĐẦU RA TỐT NGHIỆP */}
        {activeTab === "standards" && (
          <View>
            {[
              {
                title: "Ngoại ngữ (Tiếng Anh)",
                status: "passed",
                detail: "TOEIC 550 / B1 Khung Châu Âu",
                icon: "language",
              },
              {
                title: "Tin học Quốc tế",
                status: "passed",
                detail: "Chứng chỉ MOS / IC3 Đạt yêu cầu",
                icon: "laptop",
              },
              {
                title: "Giáo dục Quốc phòng - An ninh",
                status: "passed",
                detail: "Hoàn thành đủ 4 học phần GDQP",
                icon: "shield-checkmark",
              },
              {
                title: "Giáo dục Thể chất",
                status: "pending",
                detail: "Còn nợ học phần GDTC 3 (Bóng chuyền)",
                icon: "fitness",
              },
            ].map((item, idx) => (
              <View
                key={idx}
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
                    name={item.icon}
                    size={20}
                    color={item.status === "passed" ? "#059669" : "#d97706"}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: "#1e293b" }}>
                    {item.title}
                  </Text>
                  <Text style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                    {item.detail}
                  </Text>
                </View>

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
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}