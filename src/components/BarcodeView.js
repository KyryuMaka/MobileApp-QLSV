import React, { useMemo } from "react";
import { View, Text } from "react-native";
import { encodeCode39 } from "../utils/code39";

export default function BarcodeView({
  value = "",
  height = 52,
  narrowWidth = 2,
  wideWidth = 5,
  showLabel = true,
  barColor = "#0f172a",
  spaceColor = "#f8fafc",
  className = "",
}) {
  const bars = useMemo(() => {
    return encodeCode39(value, narrowWidth, wideWidth, barColor, spaceColor);
  }, [value, narrowWidth, wideWidth, barColor, spaceColor]);

  return (
    <View className={`items-center justify-center ${className}`}>
      {/* Các dải vạch */}
      <View className="flex-row items-center justify-center py-1">
        {bars.map((bar, index) => (
          <View
            key={index}
            style={{
              width: bar.width,
              height: height,
              backgroundColor: bar.color,
            }}
          />
        ))}
      </View>

      {/* Nhãn chữ số bên dưới vạch */}
      {showLabel && (
        <Text className="text-[12px] font-mono tracking-[0.25em] text-slate-700 font-bold mt-1">
          {value.toUpperCase()}
        </Text>
      )}
    </View>
  );
}