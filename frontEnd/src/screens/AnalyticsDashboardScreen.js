import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import MetricCard from "../components/MetricCard";

export default function AnalyticsDashboardScreen() {
  const [semester, setSemester] = useState("HK1-2026");

  // Dữ liệu phân tích học thuật
  const gpaBreakdown = [
    { label: "Xuất sắc (GPA ≥ 3.6)", count: 48, percentage: 14, color: "bg-indigo-600" },
    { label: "Giỏi (3.2 - 3.59)", count: 112, percentage: 32, color: "bg-blue-500" },
    { label: "Khá (2.5 - 3.19)", count: 145, percentage: 41, color: "bg-emerald-500" },
    { label: "Trung bình (2.0 - 2.49)", count: 35, percentage: 10, color: "bg-amber-500" },
    { label: "Yếu / Kém (< 2.0)", count: 12, percentage: 3, color: "bg-rose-500" },
  ];

  // Dữ liệu phân tích rèn luyện
  const drlBreakdown = [
    { label: "Xuất sắc (≥ 90 đ)", percentage: 28, color: "bg-indigo-500" },
    { label: "Tốt (80 - 89 đ)", percentage: 46, color: "bg-emerald-500" },
    { label: "Khá (65 - 79 đ)", percentage: 20, color: "bg-amber-500" },
    { label: "Trung bình / Yếu (< 65 đ)", percentage: 6, color: "bg-rose-500" },
  ];

  return (
    <ScrollView className="flex-1 bg-slate-50" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {/* 1. Header & Bộ chọn Học kỳ */}
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-xl font-black text-slate-800">Báo Cáo & Phân Tích</Text>
          <Text className="text-xs text-slate-500 mt-0.5">Khoa Công nghệ Thông tin</Text>
        </View>

        {/* Semester Selector */}
        <View className="flex-row bg-slate-200/80 p-1 rounded-xl">
          {["HK1-2026", "HK2-2026"].map((sem) => (
            <TouchableOpacity
              key={sem}
              onPress={() => setSemester(sem)}
              className={`px-3 py-1.5 rounded-lg ${semester === sem ? "bg-white shadow-sm" : ""}`}
            >
              <Text
                className={`text-xs font-bold ${
                  semester === sem ? "text-blue-600" : "text-slate-600"
                }`}
              >
                {sem}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 2. HÀNG THẺ CHỈ SỐ NHANH (KPI TIÊU BIỂU) */}
      <View className="flex-row space-x-3 mb-3">
        <MetricCard
          title="Tổng Sinh Viên"
          value="1,245"
          subText="18 lớp chuyên ngành"
          icon="people"
          iconColor="#2563eb"
          bgColor="bg-blue-50"
          trend="+5.2%"
          trendType="up"
        />
        <View className="w-3" />
        <MetricCard
          title="Tỉ Lệ Tốt Nghiệp Đúng Hạn"
          value="88.4%"
          subText="Mục tiêu năm: 85%"
          icon="school"
          iconColor="#059669"
          bgColor="bg-emerald-50"
          trend="+3.1%"
          trendType="up"
        />
      </View>

      <View className="flex-row space-x-3 mb-4">
        <MetricCard
          title="Cảnh Báo Học Vụ"
          value="24 SV"
          subText="Cần xử lý nhắc nhở"
          icon="alert-circle"
          iconColor="#e11d48"
          bgColor="bg-rose-50"
          trend="-12%"
          trendType="up" // giảm cảnh báo là tốt
        />
        <View className="w-3" />
        <MetricCard
          title="Đã Có Nơi OJT"
          value="94.6%"
          subText="246/260 SV năm cuối"
          icon="business"
          iconColor="#7c3aed"
          bgColor="bg-purple-50"
          trend="+8%"
          trendType="up"
        />
      </View>

      {/* 3. PHÂN BỐ XẾP LOẠI HỌC LỰC (GPA DISTRIBUTION) */}
      <View className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm mb-4">
        <View className="flex-row justify-between items-center mb-3">
          <View>
            <Text className="text-base font-bold text-slate-800">Phân Phối Xếp Loại GPA</Text>
            <Text className="text-xs text-slate-400 mt-0.5">Thống kê điểm tích lũy toàn khóa</Text>
          </View>
          <Ionicons name="bar-chart" size={20} color="#2563eb" />
        </View>

        {/* Thanh Progress tổng hợp đa màu */}
        <View className="h-3 w-full bg-slate-100 rounded-full flex-row overflow-hidden mb-4">
          {gpaBreakdown.map((item, idx) => (
            <View
              key={idx}
              className={`${item.color} h-full`}
              style={{ width: `${item.percentage}%` }}
            />
          ))}
        </View>

        {/* Chi tiết từng bậc học lực */}
        <View className="space-y-2.5">
          {gpaBreakdown.map((item, idx) => (
            <View key={idx} className="flex-row justify-between items-center">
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

      {/* 4. PHÂN TÍCH RÈN LUYỆN (ĐRL) & HỌC BỔNG */}
      <View className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm mb-4">
        <View className="flex-row justify-between items-center mb-3">
          <View>
            <Text className="text-base font-bold text-slate-800">Xếp Loại Điểm Rèn Luyện (ĐRL)</Text>
            <Text className="text-xs text-slate-400 mt-0.5">Tiêu chí xét Học bổng Khuyến khích</Text>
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

        <View className="space-y-2.5">
          {drlBreakdown.map((item, idx) => (
            <View key={idx} className="flex-row justify-between items-center">
              <View className="flex-row items-center">
                <View className={`w-2.5 h-2.5 rounded-full ${item.color} mr-2`} />
                <Text className="text-xs font-medium text-slate-700">{item.label}</Text>
              </View>
              <Text className="text-xs font-bold text-slate-800">{item.percentage}%</Text>
            </View>
          ))}
        </View>
      </View>

      {/* 5. TIẾN ĐỘ THU HỌC PHÍ TOÀN KHOA */}
      <View className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm mb-4">
        <View className="flex-row justify-between items-center mb-2">
          <View>
            <Text className="text-base font-bold text-slate-800">Thu Học Phí Học Kỳ</Text>
            <Text className="text-xs text-slate-400 mt-0.5">Cổng kế toán đối soát</Text>
          </View>
          <Ionicons name="wallet" size={20} color="#d97706" />
        </View>

        <View className="flex-row justify-between items-baseline my-2">
          <Text className="text-2xl font-black text-slate-900">92.4%</Text>
          <Text className="text-xs text-slate-500">
            Nợ tồn đọng: <Text className="font-bold text-rose-600">345.500.000 đ</Text>
          </Text>
        </View>

        <View className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
          <View className="h-full bg-emerald-500 rounded-full" style={{ width: "92.4%" }} />
        </View>
      </View>

      {/* 6. CHỈ SỐ DOANH NGHIỆP & CỰU SINH VIÊN */}
      <View className="bg-gradient-to-br bg-slate-900 p-5 rounded-3xl shadow-sm">
        <Text className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-1">
          Khảo Sát Việc Làm Sau Tốt Nghiệp
        </Text>
        <Text className="text-white text-base font-bold mb-3">Tỉ lệ việc làm sau 6 tháng ra trường</Text>

        <View className="flex-row justify-between pt-1">
          <View className="items-center">
            <Text className="text-2xl font-black text-emerald-400">78%</Text>
            <Text className="text-[11px] text-slate-300 mt-1">Đúng chuyên ngành</Text>
          </View>
          <View className="w-[1px] bg-slate-700 h-10" />
          <View className="items-center">
            <Text className="text-2xl font-black text-amber-400">14%</Text>
            <Text className="text-[11px] text-slate-300 mt-1">Khác khối ngành</Text>
          </View>
          <View className="w-[1px] bg-slate-700 h-10" />
          <View className="items-center">
            <Text className="text-2xl font-black text-blue-400">8%</Text>
            <Text className="text-[11px] text-slate-300 mt-1">Học Thạc sĩ / Tiến sĩ</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}