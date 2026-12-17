import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  Alert,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import TextInput from "../components/AppTextInput";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import {
  hasPermission,
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  sendNotification,
  deleteNotification,
  fetchUsers,
} from "../services/api";

const getTypeMeta = (type) => {
  switch (type) {
    case "academic_warning":
      return { label: "Cảnh báo", icon: "warning", bg: "#ffe4e6", color: "#e11d48" };
    case "tuition":
      return { label: "Học phí", icon: "cash", bg: "#fef3c7", color: "#d97706" };
    case "exam":
      return { label: "Lịch thi", icon: "document-text", bg: "#e0e7ff", color: "#4f46e5" };
    case "request":
      return { label: "Đơn từ", icon: "checkmark-done", bg: "#d1fae5", color: "#059669" };
    default:
      return { label: "Thông báo chung", icon: "notifications", bg: "#dbeafe", color: "#2563eb" };
  }
};

export default function NotificationsScreen({ navigation }) {
  const { user } = useAuth();
  const canSend = hasPermission(user?.role, "notification.send");

  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all"); // all | unread
  const [loading, setLoading] = useState(true);

  // Modal Gửi thông báo (Admin / Super Admin / Giảng viên)
  const [composeVisible, setComposeVisible] = useState(false);
  const [recipients, setRecipients] = useState([]);
  const [selectedRecipientId, setSelectedRecipientId] = useState("ALL");
  const [selectedType, setSelectedType] = useState("general");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const loadNotifications = async () => {
    try {
      const data = await fetchNotifications(user?.id);
      setItems(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", () => {
      loadNotifications();
    });
    loadNotifications();
    return unsubscribe;
  }, [navigation, user?.id]);

  const openComposeModal = async () => {
    const allUsers = await fetchUsers();
    setRecipients(allUsers.filter((u) => u.role === "student"));
    setSelectedRecipientId("ALL");
    setSelectedType("general");
    setTitle("");
    setBody("");
    setComposeVisible(true);
  };

  const handleSend = async () => {
    if (!title.trim() || !body.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập tiêu đề và nội dung thông báo.");
      return;
    }
    await sendNotification({
      recipientUserId: selectedRecipientId === "ALL" ? null : selectedRecipientId,
      senderUserId: user?.id,
      type: selectedType,
      title,
      body,
    });
    setComposeVisible(false);
    loadNotifications();
  };

  const handleMarkRead = async (item) => {
    if (!item.isRead) {
      await markNotificationRead(item.id);
      loadNotifications();
    }
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead(user?.id);
    loadNotifications();
  };

  const handleDeleteNotification = (item) => {
    Alert.alert("Xóa thông báo", `Xóa thông báo "${item.title}"?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          await deleteNotification(item.id);
          loadNotifications();
        },
      },
    ]);
  };

  const unreadCount = items.filter((i) => !i.isRead).length;
  const filtered = filter === "unread" ? items.filter((i) => !i.isRead) : items;

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      {/* Thanh lọc & Đọc tất cả */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 14,
          paddingVertical: 12,
          backgroundColor: "#ffffff",
          borderBottomWidth: 1,
          borderBottomColor: "#e2e8f0",
        }}
      >
        <View style={{ flexDirection: "row" }}>
          {[
            { key: "all", label: `Tất cả (${items.length})` },
            { key: "unread", label: `Chưa đọc (${unreadCount})` },
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setFilter(tab.key)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 9999,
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
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {unreadCount > 0 && (
          <TouchableOpacity onPress={handleMarkAllRead}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: "#2563eb" }}>
              Đọc tất cả
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, paddingBottom: 96 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 64 }}>
              <Ionicons name="notifications-off-outline" size={40} color="#94a3b8" />
              <Text style={{ fontSize: 14, fontWeight: "700", color: "#475569", marginTop: 10 }}>
                Không có thông báo nào
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const meta = getTypeMeta(item.type);
            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleMarkRead(item)}
                style={{
                  backgroundColor: item.isRead ? "#ffffff" : "#eff6ff",
                  borderWidth: 1,
                  borderColor: item.isRead ? "#f1f5f9" : "#bfdbfe",
                  padding: 14,
                  borderRadius: 16,
                  marginBottom: 10,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 12,
                      backgroundColor: meta.bg,
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 12,
                    }}
                  >
                    <Ionicons name={meta.icon} size={18} color={meta.color} />
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                      <Text style={{ fontSize: 10, fontWeight: "800", color: meta.color, textTransform: "uppercase" }}>
                        {meta.label} {item.isBroadcast ? "• Toàn Khoa" : ""}
                      </Text>
                      {!item.isRead && (
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#2563eb" }} />
                      )}
                    </View>

                    <Text style={{ fontSize: 14, fontWeight: "700", color: "#0f172a", marginTop: 3 }}>
                      {item.title}
                    </Text>
                    <Text style={{ fontSize: 12, color: "#475569", marginTop: 4, lineHeight: 18 }}>
                      {item.body}
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 }}>
                      <Text style={{ fontSize: 11, color: "#94a3b8", flex: 1 }}>
                        {item.senderName} • {(item.createdAt || "").replace("T", " ").slice(0, 16)}
                      </Text>
                      {(canSend || item.senderUserId === user?.id) && (
                        <TouchableOpacity
                          onPress={() => handleDeleteNotification(item)}
                          hitSlop={8}
                          style={{ paddingHorizontal: 6, paddingVertical: 2 }}
                        >
                          <Ionicons name="trash-outline" size={14} color="#e11d48" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Nút Gửi thông báo (theo quyền notification.send) */}
      {canSend && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={openComposeModal}
          style={{
            position: "absolute",
            bottom: 24,
            right: 20,
            backgroundColor: "#2563eb",
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderRadius: 9999,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Ionicons name="send" size={16} color="#ffffff" />
          <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 6 }}>
            Gửi thông báo
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal Soạn & Gửi thông báo */}
      <Modal
        visible={composeVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setComposeVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "85%" }}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
                Gửi Thông Báo Mới
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Người nhận
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                <TouchableOpacity
                  onPress={() => setSelectedRecipientId("ALL")}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 10,
                    marginRight: 8,
                    marginBottom: 8,
                    backgroundColor: selectedRecipientId === "ALL" ? "#2563eb" : "#f1f5f9",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: selectedRecipientId === "ALL" ? "#ffffff" : "#475569",
                    }}
                  >
                    Toàn Khoa
                  </Text>
                </TouchableOpacity>
                {recipients.map((rec) => {
                  const active = selectedRecipientId === rec.id;
                  return (
                    <TouchableOpacity
                      key={rec.id}
                      onPress={() => setSelectedRecipientId(rec.id)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 10,
                        marginRight: 8,
                        marginBottom: 8,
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
                        {rec.name} ({rec.username})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Phân loại
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {[
                  { key: "general", label: "Chung" },
                  { key: "exam", label: "Lịch thi" },
                  { key: "academic_warning", label: "Cảnh báo" },
                  { key: "tuition", label: "Học phí" },
                ].map((t) => {
                  const active = selectedType === t.key;
                  return (
                    <TouchableOpacity
                      key={t.key}
                      onPress={() => setSelectedType(t.key)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 10,
                        marginRight: 8,
                        marginBottom: 8,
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
                        {t.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Tiêu đề
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="VD: Thông báo nghỉ lễ / lịch thi..."
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  marginBottom: 12,
                }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Nội dung chi tiết
              </Text>
              <TextInput
                value={body}
                onChangeText={setBody}
                placeholder="Nhập nội dung thông báo..."
                multiline
                numberOfLines={4}
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  minHeight: 90,
                  textAlignVertical: "top",
                  marginBottom: 16,
                }}
              />

              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity
                  onPress={() => setComposeVisible(false)}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: "#f1f5f9",
                    alignItems: "center",
                    marginRight: 8,
                  }}
                >
                  <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSend}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: "#2563eb",
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>Gửi ngay</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
