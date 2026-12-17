import React, { useMemo, useState } from "react";
import { View, Text } from "react-native";
import Svg, { Rect } from "react-native-svg";
import { encodeCode39 } from "../utils/code39";

/**
 * BarcodeView (Code 39 vector SVG):
 * Tự động co giãn chuẩn tỷ lệ 1:2.5 theo chiều ngang vùng chứa (không bao giờ tràn khung thẻ,
 * kể cả với MSSV dài 10–14 ký tự), đồng thời giữ nét sắc bén để máy quét laser/camera đọc tốt.
 */
export default function BarcodeView({
  value = "",
  height = 52,
  narrowWidth = 2,
  wideWidth = 5,
  maxWidth = null,
  fillWidth = false,
  showLabel = true,
  barColor = "#0f172a",
  spaceColor = "#f8fafc",
  className = "",
}) {
  const [containerWidth, setContainerWidth] = useState(0);

  const { rects, totalWidth } = useMemo(() => {
    const clean = String(value || "").trim();
    if (!clean) return { rects: [], totalWidth: 1 };
    const bars = encodeCode39(clean, narrowWidth, wideWidth, barColor, spaceColor);
    const darkRects = [];
    let cursor = 0;
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      if (b.color === barColor) {
        darkRects.push({ x: cursor, width: b.width });
      }
      cursor += b.width;
    }
    return { rects: darkRects, totalWidth: Math.max(cursor, 1) };
  }, [value, narrowWidth, wideWidth, barColor, spaceColor]);

  const effectiveMaxWidth =
    typeof maxWidth === "number" && maxWidth > 0
      ? maxWidth
      : containerWidth > 0
      ? containerWidth
      : 0;

  const renderWidth =
    effectiveMaxWidth > 0
      ? fillWidth
        ? effectiveMaxWidth
        : Math.min(effectiveMaxWidth, totalWidth)
      : totalWidth;

  return (
    <View
      onLayout={(e) => {
        const w = Math.floor(e.nativeEvent.layout.width);
        if (w > 0 && w !== containerWidth) {
          setContainerWidth(w);
        }
      }}
      style={{ width: "100%", alignItems: "center", justifyContent: "center" }}
      className={className}
    >
      <View
        style={{
          backgroundColor: spaceColor,
          paddingVertical: 4,
          paddingHorizontal: 4,
          borderRadius: 6,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          maxWidth: "100%",
        }}
      >
        <Svg
          width={Math.max(renderWidth - 8, 1)}
          height={height}
          viewBox={`0 0 ${totalWidth} ${height}`}
          preserveAspectRatio="none"
        >
          <Rect x={0} y={0} width={totalWidth} height={height} fill={spaceColor} />
          {rects.map((r, idx) => (
            <Rect
              key={idx}
              x={r.x}
              y={0}
              width={r.width}
              height={height}
              fill={barColor}
            />
          ))}
        </Svg>
      </View>

      {showLabel && (
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            fontSize: 12,
            letterSpacing: 3,
            color: "#334155",
            fontWeight: "700",
            marginTop: 4,
          }}
        >
          {String(value || "").toUpperCase()}
        </Text>
      )}
    </View>
  );
}
