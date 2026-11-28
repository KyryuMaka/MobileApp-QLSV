import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function MetricCard({
  title,
  value,
  subText,
  icon,
  iconColor = "#2563eb",
  bgColor = "bg-blue-50",
  trend,
  trendType = "up", // up | down
}) {
  return (
    <View className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm justify-between flex-1 min-w-[150px]">
      <View className="flex-row items-center justify-between mb-2">
        <View className={`w-10 h-10 ${bgColor} rounded-xl items-center justify-center`}>
          <Ionicons name={icon} size={20} color={iconColor} />
        </View>
        {trend && (
          <View
            className={`flex-row items-center px-2 py-0.5 rounded-full ${
              trendType === "up" ? "bg-emerald-50" : "bg-rose-50"
            }`}
          >
            <Ionicons
              name={trendType === "up" ? "trending-up" : "trending-down"}
              size={12}
              color={trendType === "up" ? "#059669" : "#e11d48"}
            />
            <Text
              className={`text-[10px] font-bold ml-1 ${
                trendType === "up" ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {trend}
            </Text>
          </View>
        )}
      </View>

      <View>
        <Text className="text-2xl font-black text-slate-800 tracking-tight">{value}</Text>
        <Text className="text-xs font-semibold text-slate-600 mt-0.5">{title}</Text>
        {subText && <Text className="text-[10px] text-slate-400 mt-1">{subText}</Text>}
      </View>
    </View>
  );
}