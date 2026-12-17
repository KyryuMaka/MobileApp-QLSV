import React, { useState, useEffect } from "react";
import { View, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { resolveAssetUrl } from "../api/client";

/**
 * AppLogo: Hiển thị ảnh logo đã cấu hình trong Cài đặt IT (bo góc, fit, nền tùy chỉnh),
 * tự động fallback sang biểu tượng trường học mặc định nếu chưa có ảnh hoặc ảnh lỗi.
 */
export default function AppLogo({
  branding,
  size = 80,
  fallbackBg = "#2563eb",
  fallbackIconColor = "#ffffff",
  iconSize,
  style,
}) {
  const [imgError, setImgError] = useState(false);

  const resolvedUri = resolveAssetUrl(branding?.logoUrl);

  useEffect(() => {
    setImgError(false);
  }, [resolvedUri]);

  const shape = branding?.logoShape || "rounded";
  const fit = branding?.logoFit === "cover" ? "cover" : "contain";
  const bg =
    branding?.logoBg && branding.logoBg !== "transparent"
      ? branding.logoBg
      : "transparent";

  const borderRadius =
    shape === "circle"
      ? size / 2
      : shape === "square"
      ? 4
      : Math.round(size * 0.28);

  if (resolvedUri && !imgError) {
    return (
      <View
        style={[
          {
            width: size,
            height: size,
            borderRadius,
            backgroundColor: bg,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
            borderWidth: bg === "#ffffff" ? 1 : 0,
            borderColor: "#e2e8f0",
          },
          style,
        ]}
      >
        <Image
          source={{ uri: resolvedUri }}
          resizeMode={fit}
          onError={() => setImgError(true)}
          style={{
            width: fit === "contain" ? size * 0.88 : size,
            height: fit === "contain" ? size * 0.88 : size,
          }}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: fallbackBg,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <Ionicons
        name="school"
        size={iconSize || Math.round(size * 0.52)}
        color={fallbackIconColor}
      />
    </View>
  );
}
