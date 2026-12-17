import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../api/client";

export default function LoginScreen() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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
        {/* Logo & Header */}
        <View className="items-center mb-8">
          <View className="w-20 h-20 bg-blue-600 rounded-3xl items-center justify-center shadow-lg shadow-blue-500/30 mb-4">
            <Ionicons name="school" size={42} color="#ffffff" />
          </View>
          <Text className="text-2xl font-black text-slate-800 tracking-tight">
            KHOA CÔNG NGHỆ THÔNG TIN
          </Text>
          <Text className="text-xs text-slate-400 mt-1 uppercase font-semibold tracking-wider">
            Hệ thống Quản lý & Học vụ Tích hợp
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
              onPress={() => fillQuickAccount("SV001", "123")}
              className="bg-slate-100 py-2.5 px-4 rounded-xl flex-row items-center justify-between"
            >
              <Text className="text-xs font-semibold text-slate-700">
                3. Sinh viên <Text className="text-emerald-600 font-bold">(SV001)</Text>
              </Text>
              <Ionicons name="person" size={16} color="#059669" />
            </TouchableOpacity>
          </View>

          <Text className="text-[10px] text-center text-slate-400 mt-5">
            Kết nối máy chủ: {API_BASE_URL}
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
