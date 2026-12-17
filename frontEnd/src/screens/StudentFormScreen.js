import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { fetchClasses, createStudent, updateStudent } from "../services/api";

export default function StudentFormScreen({ route, navigation }) {
  const { mode = "create", student = {} } = route.params || {};

  const [classes, setClasses] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    studentCode: student.studentCode || "",
    fullName: student.fullName || "",
    gender: student.gender || "Nam",
    dob: student.dob || "2004-01-01",
    email: student.email || "",
    phone: student.phone || "",
    address: student.address || "",
    classId: student.classId || "cls1",
    status: student.status || "active",
  });

  useEffect(() => {
    fetchClasses().then((data) => {
      setClasses(data);
      if (!student.classId && data.length > 0) {
        setForm((prev) => ({ ...prev, classId: data[0].id }));
      }
    });
  }, []);

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!form.studentCode.trim() || !form.fullName.trim()) {
      Alert.alert("Lỗi", "Mã sinh viên và họ tên không được để trống!");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "create") {
        await createStudent(form);
      } else {
        await updateStudent(student.id, form);
      }
      Alert.alert(
        "Thành công",
        mode === "create" ? "Đã thêm sinh viên mới!" : "Đã cập nhật hồ sơ sinh viên!",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      Alert.alert("Lỗi", "Không thể lưu thông tin sinh viên.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-slate-50 p-4">
      <View className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
        {/* Mã sinh viên */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-1">
            Mã sinh viên <Text className="text-red-500">*</Text>
          </Text>
          <TextInput
            placeholder="VD: SV007"
            value={form.studentCode}
            onChangeText={(t) => handleChange("studentCode", t)}
            editable={mode === "create"}
            autoCapitalize="characters"
            className={`border rounded-xl px-3 py-2.5 text-sm ${
              mode === "create"
                ? "border-slate-200 bg-white"
                : "border-slate-100 bg-slate-50 text-slate-500"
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

        {/* Chọn Lớp sinh hoạt (FK -> classes.id) */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-2">
            Lớp sinh hoạt (Ngành & Khóa)
          </Text>
          {classes.map((cls) => {
            const active = form.classId === cls.id;
            return (
              <TouchableOpacity
                key={cls.id}
                onPress={() => handleChange("classId", cls.id)}
                className={`p-3 rounded-xl mb-2 border ${
                  active ? "bg-blue-50 border-blue-600" : "bg-white border-slate-200"
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    active ? "text-blue-700" : "text-slate-700"
                  }`}
                >
                  {cls.className} • {cls.major}
                </Text>
                <Text className="text-[11px] text-slate-500 mt-0.5">
                  {cls.courseYear} • CVHT: {cls.advisor}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Giới tính */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-1.5">Giới tính</Text>
          <View className="flex-row">
            {["Nam", "Nữ", "Khác"].map((g) => {
              const active = form.gender === g;
              return (
                <TouchableOpacity
                  key={g}
                  onPress={() => handleChange("gender", g)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 12,
                    marginRight: 8,
                    borderWidth: 1,
                    backgroundColor: active ? "#eff6ff" : "#ffffff",
                    borderColor: active ? "#2563eb" : "#e2e8f0",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: active ? "#2563eb" : "#475569",
                    }}
                  >
                    {g}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Ngày sinh */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-1">Ngày sinh</Text>
          <TextInput
            placeholder="YYYY-MM-DD (VD: 2004-05-14)"
            value={form.dob}
            onChangeText={(t) => handleChange("dob", t)}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white"
          />
        </View>

        {/* Email */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-1">Email</Text>
          <TextInput
            placeholder="VD: an.nv@university.edu.vn"
            keyboardType="email-address"
            autoCapitalize="none"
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

        {/* Địa chỉ */}
        <View className="mb-3">
          <Text className="text-xs font-semibold text-slate-600 mb-1">Địa chỉ thường trú</Text>
          <TextInput
            placeholder="VD: Quận Bình Thạnh, TP. Hồ Chí Minh"
            value={form.address}
            onChangeText={(t) => handleChange("address", t)}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white"
          />
        </View>

        {/* Trạng thái sinh viên */}
        <View className="mb-2">
          <Text className="text-xs font-semibold text-slate-600 mb-2">Trạng thái</Text>
          <View className="flex-row">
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
        disabled={submitting}
        className="bg-blue-600 rounded-xl py-4 items-center justify-center mt-5 mb-10 shadow-md shadow-blue-500/30"
      >
        {submitting ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text className="text-white font-bold text-base">
            {mode === "create" ? "Thêm sinh viên" : "Lưu thay đổi"}
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}
