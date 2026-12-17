import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import TextInput from "../components/AppTextInput";
import { Ionicons } from "@expo/vector-icons";
import MetricCard from "../components/MetricCard";
import { fetchAnalyticsData } from "../services/api";

const pad2 = (n) => String(n).padStart(2, "0");

const toISODate = (date) =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

const formatVNDate = (iso) => {
  if (!iso || iso.length < 10) return iso;
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

const subtractMonths = (date, months) => {
  const copy = new Date(date.getFullYear(), date.getMonth() - months, date.getDate());
  return copy;
};

export default function AnalyticsDashboardScreen({ navigation }) {
  const defaultRange = useMemo(() => {
    const today = new Date();
    const oneMonthAgo = subtractMonths(today, 1);
    return {
      today,
      startDate: toISODate(oneMonthAgo),
      endDate: toISODate(today),
    };
  }, []);

  const rangePresets = useMemo(() => {
    const today = defaultRange.today;
    const endIso = toISODate(today);
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const threeMonthsAgo = subtractMonths(today, 3);
    const year = today.getFullYear();

    return [
      { label: "1 tháng gần nhất", startDate: defaultRange.startDate, endDate: endIso },
      { label: "Tháng này", startDate: toISODate(firstOfMonth), endDate: endIso },
      { label: "3 tháng gần nhất", startDate: toISODate(threeMonthsAgo), endDate: endIso },
      { label: `Cả năm ${year}`, startDate: `${year}-01-01`, endDate: `${year}-12-31` },
    ];
  }, [defaultRange]);

  const [startDate, setStartDate] = useState(defaultRange.startDate);
  const [endDate, setEndDate] = useState(defaultRange.endDate);

  const [rangeModalVisible, setRangeModalVisible] = useState(false);
  const [draftStart, setDraftStart] = useState(defaultRange.startDate);
  const [draftEnd, setDraftEnd] = useState(defaultRange.endDate);

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchAnalyticsData({ startDate, endDate });
      setAnalytics(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation, startDate, endDate]);

  useEffect(() => {
    loadData();
  }, [startDate, endDate]);

  const openRangeModal = () => {
    setDraftStart(startDate);
    setDraftEnd(endDate);
    setRangeModalVisible(true);
  };

  const applyCustomRange = () => {
    const isoRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!isoRegex.test(draftStart) || !isoRegex.test(draftEnd)) {
      Alert.alert("Sai định dạng ngày", "Vui lòng nhập đúng định dạng YYYY-MM-DD (VD: 2026-11-17).");
      return;
    }
    if (draftStart > draftEnd) {
      Alert.alert("Khoảng thời gian không hợp lệ", "Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.");
      return;
    }
    setStartDate(draftStart);
    setEndDate(draftEnd);
    setRangeModalVisible(false);
  };

  if (loading || !analytics) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const { kpis, gpaBreakdown, drlBreakdown, tuitionStat, alumniSurvey } = analytics;

  return (
    <ScrollView className="flex-1 bg-slate-50" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {/* 1. Header & Thanh chọn Khoảng thời gian (mặc định 1 tháng tính đến hôm nay) */}
      <View className="mb-4">
        <Text className="text-xl font-black text-slate-800">Báo Cáo & Phân Tích</Text>
        <Text className="text-xs text-slate-500 mt-0.5">
          Khoa Công nghệ Thông tin • Số liệu tổng hợp theo khoảng thời gian
        </Text>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={openRangeModal}
          style={{
            marginTop: 12,
            backgroundColor: "#ffffff",
            borderWidth: 1,
            borderColor: "#bfdbfe",
            borderRadius: 16,
            paddingHorizontal: 14,
            paddingVertical: 12,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1, paddingRight: 8 }}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: "#eff6ff",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10,
              }}
            >
              <Ionicons name="calendar" size={18} color="#2563eb" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#64748b" }}>
                KHOẢNG THỜI GIAN BÁO CÁO
              </Text>
              <Text style={{ fontSize: 13, fontWeight: "800", color: "#1d4ed8", marginTop: 1 }}>
                {formatVNDate(startDate)} → {formatVNDate(endDate)}
              </Text>
            </View>
          </View>

          <View
            style={{
              backgroundColor: "#2563eb",
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 10,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#ffffff" }}>Thay đổi</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* 2. HÀNG THẺ CHỈ SỐ NHANH */}
      <View className="flex-row mb-3">
        <MetricCard
          title="Tổng Sinh Viên"
          value={kpis.totalStudents}
          subText={`${kpis.totalClasses} lớp sinh hoạt`}
          icon="people"
          iconColor="#2563eb"
          bgColor="bg-blue-50"
        />
        <View className="w-3" />
        <MetricCard
          title="Chuyên Cần Kỳ Này"
          value={kpis.attendanceRate}
          subText={kpis.attendanceDetail}
          icon="checkbox"
          iconColor="#0d9488"
          bgColor="bg-teal-50"
        />
      </View>

      <View className="flex-row mb-4">
        <MetricCard
          title="Cảnh Báo Học Vụ"
          value={kpis.warningsCount}
          subText="Trong khoảng thời gian chọn"
          icon="alert-circle"
          iconColor="#e11d48"
          bgColor="bg-rose-50"
        />
        <View className="w-3" />
        <MetricCard
          title="Tham Gia OJT"
          value={kpis.internshipRate}
          subText={kpis.internshipDetail}
          icon="business"
          iconColor="#7c3aed"
          bgColor="bg-purple-50"
        />
      </View>

      {/* 3. PHÂN BỐ XẾP LOẠI HỌC LỰC (GPA DISTRIBUTION) */}
      <View className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm mb-4">
        <View className="flex-row justify-between items-center mb-3">
          <View>
            <Text className="text-base font-bold text-slate-800">Phân Phối Xếp Loại GPA</Text>
            <Text className="text-xs text-slate-400 mt-0.5">Tính trực tiếp từ bảng grades & subjects</Text>
          </View>
          <Ionicons name="bar-chart" size={20} color="#2563eb" />
        </View>

        <View className="h-3 w-full bg-slate-100 rounded-full flex-row overflow-hidden mb-4">
          {gpaBreakdown.map((item, idx) => (
            <View
              key={idx}
              className={`${item.color} h-full`}
              style={{ width: `${item.percentage}%` }}
            />
          ))}
        </View>

        <View>
          {gpaBreakdown.map((item, idx) => (
            <View key={idx} className="flex-row justify-between items-center mb-1.5">
              <View className="flex-row items-center flex-1 pr-2">
                <View className={`w-2.5 h-2.5 rounded-full ${item.color} mr-2`} />
                <Text className="text-xs font-medium text-slate-700">{item.label}</Text>
              </View>
              <View className="flex-row items-center">
                <Text className="text-xs font-bold text-slate-900 mr-2">{item.count} SV</Text>
                <Text className="text-xs font-semibold text-slate-400 w-10 text-right">
                  {item.percentage}%
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* 4. PHÂN TÍCH RÈN LUYỆN (ĐRL) */}
      <View className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm mb-4">
        <View className="flex-row justify-between items-center mb-3">
          <View>
            <Text className="text-base font-bold text-slate-800">Xếp Loại Điểm Rèn Luyện (ĐRL)</Text>
            <Text className="text-xs text-slate-400 mt-0.5">Lọc sự kiện diễn ra trong khoảng thời gian</Text>
          </View>
          <Ionicons name="ribbon" size={20} color="#059669" />
        </View>

        <View className="h-3 w-full bg-slate-100 rounded-full flex-row overflow-hidden mb-4">
          {drlBreakdown.map((item, idx) => (
            <View
              key={idx}
              className={`${item.color} h-full`}
              style={{ width: `${item.percentage}%` }}
            />
          ))}
        </View>

        <View>
          {drlBreakdown.map((item, idx) => (
            <View key={idx} className="flex-row justify-between items-center mb-1.5">
              <View className="flex-row items-center">
                <View className={`w-2.5 h-2.5 rounded-full ${item.color} mr-2`} />
                <Text className="text-xs font-medium text-slate-700">{item.label}</Text>
              </View>
              <Text className="text-xs font-bold text-slate-800">
                {item.count} SV ({item.percentage}%)
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* 5. TIẾN ĐỘ THU HỌC PHÍ TOÀN KHOA */}
      <View className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm mb-4">
        <View className="flex-row justify-between items-center mb-2">
          <View>
            <Text className="text-base font-bold text-slate-800">Thu Học Phí Trong Kỳ</Text>
            <Text className="text-xs text-slate-400 mt-0.5">Tổng hợp từ bảng tuitions</Text>
          </View>
          <Ionicons name="wallet" size={20} color="#d97706" />
        </View>

        <View className="flex-row justify-between items-baseline my-2">
          <Text className="text-2xl font-black text-slate-900">{tuitionStat.percentage}</Text>
          <Text className="text-xs text-slate-500">
            Nợ tồn đọng: <Text className="font-bold text-rose-600">{tuitionStat.totalDebt}</Text>
          </Text>
        </View>

        <View className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
          <View
            className="h-full bg-emerald-500 rounded-full"
            style={{ width: `${Math.min(100, tuitionStat.rawPercentage)}%` }}
          />
        </View>
      </View>

      {/* 6. CHỈ SỐ DOANH NGHIỆP & CỰU SINH VIÊN */}
      <View className="bg-slate-900 p-5 rounded-3xl shadow-sm">
        <Text className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-1">
          Khảo Sát Việc Làm Sau Tốt Nghiệp
        </Text>
        <Text className="text-white text-base font-bold mb-3">
          Tỉ lệ việc làm sau 6 tháng ra trường
        </Text>

        <View className="flex-row justify-between pt-1">
          <View className="items-center">
            <Text className="text-2xl font-black text-emerald-400">{alumniSurvey.rightField}%</Text>
            <Text className="text-[11px] text-slate-300 mt-1">Đúng chuyên ngành</Text>
          </View>
          <View className="w-[1px] bg-slate-700 h-10" />
          <View className="items-center">
            <Text className="text-2xl font-black text-amber-400">{alumniSurvey.otherField}%</Text>
            <Text className="text-[11px] text-slate-300 mt-1">Khác khối ngành</Text>
          </View>
          <View className="w-[1px] bg-slate-700 h-10" />
          <View className="items-center">
            <Text className="text-2xl font-black text-blue-400">{alumniSurvey.postGrad}%</Text>
            <Text className="text-[11px] text-slate-300 mt-1">Học Thạc sĩ / Tiến sĩ</Text>
          </View>
        </View>
      </View>

      {/* Modal Chọn Khoảng Thời Gian Báo Cáo */}
      <Modal
        visible={rangeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRangeModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setRangeModalVisible(false)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.45)",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={{ backgroundColor: "#ffffff", borderRadius: 24, padding: 20 }}
          >
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
              Chọn Khoảng Thời Gian Báo Cáo
            </Text>

            <Text style={{ fontSize: 11, fontWeight: "700", color: "#64748b", marginBottom: 8 }}>
              MỐC THỜI GIAN NHANH (TÍNH ĐẾN HÔM NAY)
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 14 }}>
              {rangePresets.map((preset) => {
                const active = draftStart === preset.startDate && draftEnd === preset.endDate;
                return (
                  <TouchableOpacity
                    key={preset.label}
                    onPress={() => {
                      setDraftStart(preset.startDate);
                      setDraftEnd(preset.endDate);
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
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
                        color: active ? "#ffffff" : "#334155",
                      }}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Từ ngày (YYYY-MM-DD)
            </Text>
            <TextInput
              value={draftStart}
              onChangeText={setDraftStart}
              placeholder="2026-11-17"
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
              Đến ngày (YYYY-MM-DD)
            </Text>
            <TextInput
              value={draftEnd}
              onChangeText={setDraftEnd}
              placeholder="2026-12-17"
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
                onPress={() => setRangeModalVisible(false)}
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
                onPress={applyCustomRange}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: "#2563eb",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>Áp dụng</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}
