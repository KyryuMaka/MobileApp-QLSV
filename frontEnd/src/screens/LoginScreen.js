import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  ActivityIndicator,
} from "react-native";
import TextInput from "../components/AppTextInput";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useBranding } from "../context/BrandingContext";
import AppLogo from "../components/AppLogo";
import { getApiBaseUrl, setApiBaseUrl, checkBackendHealth } from "../api/client";

export default function LoginScreen() {
  const { login } = useAuth();
  const { branding, refreshBranding } = useBranding();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Modal đổi IP máy chủ khi chuyển Wi-Fi trên điện thoại thật
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());
  const [ipModalVisible, setIpModalVisible] = useState(false);
  const [draftUrl, setDraftUrl] = useState(getApiBaseUrl());
  const [testingConn, setTestingConn] = useState(false);

  const handleSaveApiUrl = async () => {
    const updated = setApiBaseUrl(draftUrl);
    setApiUrl(updated);
    setDraftUrl(updated);
    setTestingConn(true);
    const health = await checkBackendHealth();
    setTestingConn(false);
    if (health.success) {
      setIpModalVisible(false);
      refreshBranding();
      Alert.alert("Kết nối thành công", `Đã kết nối tới Backend:\n${updated}`);
    } else {
      Alert.alert("Chưa kết nối được", health.message);
    }
  };

  const handleLogin = async (u = username, p = password) => {
    if (!u.trim() || !p) {
      Alert.alert("Thông báo", "Vui lòng nhập tài khoản và mật khẩu!");
      return;
    }
    setSubmitting(true);
    try {
      const res = await login(u, p);
      if (!res.success) {
        Alert.alert("Đăng nhập thất bại", res.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillQuickAccount = (userAccount, passAccount) => {
    if (submitting) return;
    setUsername(userAccount);
    setPassword(passAccount);
    handleLogin(userAccount, passAccount);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 bg-white"
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
        className="p-6"
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo & Header (tự động đồng bộ từ Cài đặt IT) */}
        <View className="items-center mb-8">
          <AppLogo branding={branding} size={84} style={{ marginBottom: 16 }} />
          <Text className="text-2xl font-black text-slate-800 tracking-tight text-center">
            {branding?.facultyName || "KHOA CÔNG NGHỆ THÔNG TIN"}
          </Text>
          <Text className="text-xs text-slate-400 mt-1 uppercase font-semibold tracking-wider text-center">
            {branding?.subtitle || "Hệ thống Quản lý & Học vụ Tích hợp"}
          </Text>
        </View>

        {/* Input Form */}
        <View className="space-y-4">
          <View>
            <Text className="text-xs font-bold text-slate-600 mb-1.5 uppercase">
              Tài khoản / Mã sinh viên
            </Text>
            <View className="flex-row items-center border border-slate-200 rounded-2xl px-3.5 py-3 bg-slate-50">
              <Ionicons name="person-outline" size={20} color="#64748b" />
              <TextInput
                placeholder="Nhập mã SV hoặc tên đăng nhập..."
                placeholderTextColor="#94a3b8"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                editable={!submitting}
                className="flex-1 ml-2 text-sm text-slate-800"
              />
            </View>
          </View>

          <View className="mt-3">
            <Text className="text-xs font-bold text-slate-600 mb-1.5 uppercase">
              Mật khẩu
            </Text>
            <View className="flex-row items-center border border-slate-200 rounded-2xl px-3.5 py-3 bg-slate-50">
              <Ionicons name="lock-closed-outline" size={20} color="#64748b" />
              <TextInput
                placeholder="Nhập mật khẩu..."
                placeholderTextColor="#94a3b8"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                editable={!submitting}
                className="flex-1 ml-2 text-sm text-slate-800"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color="#94a3b8"
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            disabled={submitting}
            onPress={() => handleLogin()}
            className="bg-blue-600 rounded-2xl py-4 items-center justify-center mt-6 shadow-md shadow-blue-500/30"
          >
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text className="text-white font-bold text-base">Đăng Nhập</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Đăng nhập nhanh phục vụ kiểm thử */}
        <View className="mt-10 pt-6 border-t border-slate-100">
          <Text className="text-xs text-center font-bold text-slate-400 uppercase tracking-wider mb-3">
            Tài khoản dùng thử nhanh (Test Roles)
          </Text>
          <View className="space-y-2">
            <TouchableOpacity
              disabled={submitting}
              onPress={() => fillQuickAccount("superadmin", "123")}
              className="bg-purple-50 border border-purple-200 py-2.5 px-4 rounded-xl flex-row items-center justify-between mb-2"
            >
              <Text className="text-xs font-semibold text-purple-900">
                0. Quản trị Hệ thống / IT{" "}
                <Text className="text-purple-700 font-bold">(superadmin)</Text>
              </Text>
              <Ionicons name="key" size={16} color="#7c3aed" />
            </TouchableOpacity>

            <TouchableOpacity
              disabled={submitting}
              onPress={() => fillQuickAccount("admin", "123")}
              className="bg-slate-100 py-2.5 px-4 rounded-xl flex-row items-center justify-between mb-2"
            >
              <Text className="text-xs font-semibold text-slate-700">
                1. Ban Chủ Nhiệm / Admin <Text className="text-blue-600 font-bold">(admin)</Text>
              </Text>
              <Ionicons name="shield-checkmark" size={16} color="#2563eb" />
            </TouchableOpacity>

            <TouchableOpacity
              disabled={submitting}
              onPress={() => fillQuickAccount("gv_ha", "123")}
              className="bg-slate-100 py-2.5 px-4 rounded-xl flex-row items-center justify-between mb-2"
            >
              <Text className="text-xs font-semibold text-slate-700">
                2. Giảng viên / CVHT <Text className="text-indigo-600 font-bold">(gv_ha)</Text>
              </Text>
              <Ionicons name="school" size={16} color="#4f46e5" />
            </TouchableOpacity>

            <TouchableOpacity
              disabled={submitting}
              onPress={() => fillQuickAccount("SV001", "SV001")}
              className="bg-slate-100 py-2.5 px-4 rounded-xl flex-row items-center justify-between"
            >
              <Text className="text-xs font-semibold text-slate-700">
                3. Sinh viên <Text className="text-emerald-600 font-bold">(SV001 / MK: SV001)</Text>
              </Text>
              <Ionicons name="person" size={16} color="#059669" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => {
              setDraftUrl(apiUrl);
              setIpModalVisible(true);
            }}
            style={{
              marginTop: 18,
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 12,
              backgroundColor: "#f8fafc",
              borderWidth: 1,
              borderColor: "#e2e8f0",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="server-outline" size={14} color="#2563eb" />
            <Text style={{ fontSize: 11, color: "#475569", marginLeft: 6, fontWeight: "600" }}>
              Máy chủ: {apiUrl}
            </Text>
            <Text style={{ fontSize: 11, color: "#2563eb", marginLeft: 6, fontWeight: "800" }}>
              Đổi IP
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Modal Đổi IP / Địa chỉ Máy chủ Backend */}
      <Modal
        visible={ipModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIpModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 20 }}
        >
          <View style={{ backgroundColor: "#ffffff", borderRadius: 24, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 4 }}>
              Cấu Hình Địa Chỉ Backend
            </Text>
            <Text style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
              Nhập IP Wi-Fi máy tính (VD: 10.33.2.194) hoặc URL đầy đủ:
            </Text>
            <TextInput
              value={draftUrl}
              onChangeText={setDraftUrl}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="10.33.2.194"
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
                onPress={() => setIpModalVisible(false)}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", marginRight: 8 }}
              >
                <Text style={{ fontWeight: "700", color: "#475569" }}>Đóng</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={testingConn}
                onPress={handleSaveApiUrl}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#2563eb", alignItems: "center" }}
              >
                {testingConn ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>Lưu & Kiểm tra</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}
