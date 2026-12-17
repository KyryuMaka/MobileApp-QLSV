import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import {
  fetchRequests,
  createStudentRequest,
  reviewStudentRequest,
  hasPermission,
} from "../services/api";

const REQUEST_TYPES = [
  "Đơn xin hoãn thi cuối kỳ",
  "Giấy xác nhận sinh viên (Vay vốn)",
  "Đơn xin cấp lại thẻ sinh viên",
  "Đơn xin bảo lưu học tập",
];

export default function RequestsScreen() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const canReviewRequests = hasPermission(user?.role, "request.review");

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedType, setSelectedType] = useState(REQUEST_TYPES[0]);
  const [reason, setReason] = useState("");

  const loadRequests = async () => {
    try {
      const data = await fetchRequests(isStudent ? { studentId: user?.studentId } : {});
      setRequests(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [user?.studentId, isStudent]);

  const handleAction = (id, newStatus) => {
    Alert.alert(
      "Xác nhận",
      `Bạn muốn ${newStatus === "approved" ? "Duyệt" : "Từ chối"} đơn này?`,
      [
        { text: "Hủy" },
        {
          text: "Đồng ý",
          onPress: async () => {
            await reviewStudentRequest(id, newStatus, user?.lecturerId);
            loadRequests();
          },
        },
      ]
    );
  };

  const handleCreateRequest = async () => {
    if (!reason.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập lý do gửi đơn.");
      return;
    }
    await createStudentRequest({
      studentId: user?.studentId,
      type: selectedType,
      reason,
    });
    setReason("");
    setModalVisible(false);
    loadRequests();
  };

  if (loading) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 14, paddingBottom: 90 }}
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <Ionicons name="document-text-outline" size={38} color="#94a3b8" />
            <Text className="text-sm font-semibold text-slate-500 mt-2">
              Chưa có đơn từ học vụ nào
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm">
            <View className="flex-row justify-between items-start mb-2">
              <View className="flex-1 pr-2">
                <Text className="text-sm font-bold text-slate-800">{item.type}</Text>
                <Text className="text-xs text-slate-500 mt-0.5">
                  SV: {item.studentName} ({item.studentCode}) • Ngày nộp: {item.submittedDate}
                </Text>
                {item.reviewerName && (
                  <Text className="text-[11px] text-slate-400 mt-0.5">
                    Người xử lý: {item.reviewerName}
                  </Text>
                )}
              </View>
              <View
                className={`px-2 py-0.5 rounded-full ${
                  item.status === "approved"
                    ? "bg-emerald-100"
                    : item.status === "rejected"
                    ? "bg-rose-100"
                    : "bg-amber-100"
                }`}
              >
                <Text
                  className={`text-[10px] font-bold ${
                    item.status === "approved"
                      ? "text-emerald-700"
                      : item.status === "rejected"
                      ? "text-rose-700"
                      : "text-amber-700"
                  }`}
                >
                  {item.status === "approved"
                    ? "Đã duyệt"
                    : item.status === "rejected"
                    ? "Từ chối"
                    : "Chờ duyệt"}
                </Text>
              </View>
            </View>

            <View className="bg-slate-50 p-3 rounded-xl my-2">
              <Text className="text-xs text-slate-600">
                <Text className="font-semibold text-slate-700">Lý do: </Text>
                {item.reason}
              </Text>
            </View>

            {canReviewRequests && item.status === "pending" && (
              <View className="flex-row mt-2">
                <TouchableOpacity
                  onPress={() => handleAction(item.id, "approved")}
                  className="flex-1 bg-emerald-600 py-2.5 rounded-xl items-center mr-2"
                >
                  <Text className="text-white text-xs font-bold">Chấp thuận</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleAction(item.id, "rejected")}
                  className="flex-1 bg-rose-50 border border-rose-200 py-2.5 rounded-xl items-center"
                >
                  <Text className="text-rose-600 text-xs font-bold">Từ chối</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      />

      {/* Nút tạo đơn mới dành cho Sinh viên */}
      {isStudent && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setModalVisible(true)}
          className="absolute bottom-6 right-6 bg-blue-600 px-4 py-3.5 rounded-full flex-row items-center shadow-lg shadow-blue-500/30"
        >
          <Ionicons name="add" size={20} color="#ffffff" />
          <Text className="text-white font-bold text-xs ml-1">Tạo đơn mới</Text>
        </TouchableOpacity>
      )}

      {/* Modal tạo đơn mới cho Sinh viên */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 bg-black/45 justify-end">
          <View className="bg-white rounded-t-3xl p-5">
            <Text className="text-base font-bold text-slate-800 mb-3">
              Gửi Đơn Từ Học Vụ Mới
            </Text>

            <Text className="text-xs font-semibold text-slate-600 mb-2">Loại đơn</Text>
            {REQUEST_TYPES.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setSelectedType(t)}
                className={`p-3 rounded-xl mb-2 border ${
                  selectedType === t
                    ? "bg-blue-50 border-blue-600"
                    : "bg-white border-slate-200"
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    selectedType === t ? "text-blue-700" : "text-slate-700"
                  }`}
                >
                  {t}
                </Text>
              </TouchableOpacity>
            ))}

            <Text className="text-xs font-semibold text-slate-600 mt-2 mb-1.5">
              Lý do chi tiết
            </Text>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Nhập lý do gửi đơn..."
              multiline
              numberOfLines={3}
              className="border border-slate-200 rounded-xl p-3 text-sm text-slate-800 bg-slate-50 mb-4"
            />

            <View className="flex-row">
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                className="flex-1 bg-slate-100 py-3 rounded-xl items-center mr-2"
              >
                <Text className="text-xs font-bold text-slate-600">Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCreateRequest}
                className="flex-1 bg-blue-600 py-3 rounded-xl items-center"
              >
                <Text className="text-xs font-bold text-white">Gửi đơn</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
