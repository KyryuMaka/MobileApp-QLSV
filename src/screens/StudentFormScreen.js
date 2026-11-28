import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";

export default function StudentFormScreen({ route, navigation }) {
  const { mode = "create", student = {} } = route.params || {};

  const [form, setForm] = useState({
    studentCode: student.studentCode || "",
    fullName: student.fullName || "",
    email: student.email || "",
    phone: student.phone || "",
    major: student.major || "",
    courseYear: student.courseYear || "",
    status: student.status || "active",
  });

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    if (!form.studentCode.trim() || !form.fullName.trim()) {
      Alert.alert("Lỗi", "Mã sinh viên và họ tên không được để trống!");
      return;
    }

    // Sau này sẽ gọi API POST hoặc PUT ở đây
    Alert.alert("Thành công", mode === "create" ? "Thêm mới thành công!" : "Cập nhật thành công!", [
      { text: "OK", onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <ScrollView className="flex-1 bg-slate-50 p-4">
      <View className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
        {/* Mã sinh viên */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-1">
            Mã sinh viên <Text className="text-red-500">*</Text>
          </Text>
          <TextInput
            placeholder="VD: SV001"
            value={form.studentCode}
            onChangeText={(t) => handleChange("studentCode", t)}
            editable={mode === "create"}
            className={`border rounded-xl px-3 py-2.5 text-sm ${
              mode === "create" ? "border-slate-200 bg-white" : "border-slate-100 bg-slate-50 text-slate-500"
            }`}
          />
        </View>

        {/* Họ và tên */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-1">
            Họ và tên <Text className="text-red-500">*</Text>
          </Text>
          <TextInput
            placeholder="VD: Nguyễn Văn An"
            value={form.fullName}
            onChangeText={(t) => handleChange("fullName", t)}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white"
          />
        </View>

        {/* Ngành học */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-1">Ngành học</Text>
          <TextInput
            placeholder="VD: Công nghệ thông tin"
            value={form.major}
            onChangeText={(t) => handleChange("major", t)}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white"
          />
        </View>

        {/* Khóa học */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-1">Khóa học</Text>
          <TextInput
            placeholder="VD: K20"
            value={form.courseYear}
            onChangeText={(t) => handleChange("courseYear", t)}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white"
          />
        </View>

        {/* Email */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-1">Email</Text>
          <TextInput
            placeholder="VD: an.nguyen@example.com"
            keyboardType="email-address"
            value={form.email}
            onChangeText={(t) => handleChange("email", t)}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white"
          />
        </View>

        {/* Số điện thoại */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-1">Số điện thoại</Text>
          <TextInput
            placeholder="VD: 0901234567"
            keyboardType="phone-pad"
            value={form.phone}
            onChangeText={(t) => handleChange("phone", t)}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white"
          />
        </View>

        {/* Trạng thái sinh viên */}
        <View className="mb-2">
          <Text className="text-xs font-semibold text-slate-600 mb-2">Trạng thái</Text>
          <View className="flex-row space-x-2">
            {[
              { key: "active", label: "Đang học" },
              { key: "on_leave", label: "Bảo lưu" },
              { key: "graduated", label: "Tốt nghiệp" },
            ].map((st) => (
              <TouchableOpacity
                key={st.key}
                onPress={() => handleChange("status", st.key)}
                className={`px-3 py-2 rounded-xl mr-2 border ${
                  form.status === st.key
                    ? "bg-blue-50 border-blue-600"
                    : "border-slate-200 bg-white"
                }`}
              >
                <Text
                  className={`text-xs font-medium ${
                    form.status === st.key ? "text-blue-600" : "text-slate-600"
                  }`}
                >
                  {st.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Submit Button */}
      <TouchableOpacity
        onPress={handleSubmit}
        className="bg-blue-600 rounded-xl py-4 items-center justify-center mt-5 mb-10 shadow-md shadow-blue-500/30"
      >
        <Text className="text-white font-bold text-base">
          {mode === "create" ? "Thêm sinh viên" : "Lưu thay đổi"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}