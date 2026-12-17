import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import MetricCard from "../components/MetricCard";
import { fetchSemesters, fetchAnalyticsData } from "../services/api";

export default function AnalyticsDashboardScreen({ navigation }) {
  const [semesters, setSemesters] = useState([]);
  const [selectedSemesterId, setSelectedSemesterId] = useState("sem1");
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async (semId = selectedSemesterId) => {
    setLoading(true);
    try {
      const [sems, data] = await Promise.all([
        fetchSemesters(),
        fetchAnalyticsData(semId),
      ]);
      setSemesters(sems);
      setAnalytics(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", () => {
      loadData(selectedSemesterId);
    });
    return unsubscribe;
  }, [navigation, selectedSemesterId]);

  useEffect(() => {
    loadData(selectedSemesterId);
  }, [selectedSemesterId]);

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
      {/* 1. Header & Bộ chọn Học kỳ (từ bảng semesters) */}
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-xl font-black text-slate-800">Báo Cáo & Phân Tích</Text>
          <Text className="text-xs text-slate-500 mt-0.5">Tổng hợp động từ các bảng dữ liệu</Text>
        </View>

        <View className="flex-row bg-slate-200 p-1 rounded-xl">
          {semesters.map((sem) => {
            const isActive = selectedSemesterId === sem.id;
            return (
              <TouchableOpacity
                key={sem.id}
                onPress={() => setSelectedSemesterId(sem.id)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 8,
                  backgroundColor: isActive ? "#ffffff" : "transparent",
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: isActive ? "#2563eb" : "#475569",
                  }}
                >
                  {sem.code}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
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
          title="Đang Theo Học"
          value={kpis.activeRate}
          subText="Tỉ lệ duy trì học vụ"
          icon="school"
          iconColor="#059669"
          bgColor="bg-emerald-50"
        />
      </View>

      <View className="flex-row mb-4">
        <MetricCard
          title="Cảnh Báo Học Vụ"
          value={kpis.warningsCount}
          subText="Theo học kỳ đang chọn"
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

        <View className="space-y-2.5">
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
            <Text className="text-xs text-slate-400 mt-0.5">Tính từ bảng event_registrations & events</Text>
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
            <Text className="text-base font-bold text-slate-800">Thu Học Phí Học Kỳ</Text>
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
    </ScrollView>
  );
}
