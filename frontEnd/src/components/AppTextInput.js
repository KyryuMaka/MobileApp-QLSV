import React, { useRef, useEffect, useState } from "react";
import { TextInput, Platform } from "react-native";

/**
 * AppTextInput: Hỗ trợ gõ Tiếng Việt (Telex / VNI) mượt mà trên mọi nền tảng
 * (đặc biệt khắc phục lỗi mất dấu / nhảy con trỏ của controlled TextInput trên iOS Fabric).
 */
export default function AppTextInput({
  value,
  defaultValue,
  onChangeText,
  onFocus,
  onBlur,
  controlled = false,
  keyboardType = "default",
  autoCorrect = false,
  spellCheck = false,
  editable = true,
  ...rest
}) {
  const inputRef = useRef(null);
  const lastTextRef = useRef(value ?? defaultValue ?? "");
  const isFocusedRef = useRef(false);
  const [syncKey, setSyncKey] = useState(0);

  // Các ô số / định dạng mặt nạ (ngày sinh, SĐT) hoặc ô chỉ đọc / Web dùng controlled trực tiếp
  const shouldUseControlled =
    controlled ||
    !editable ||
    Platform.OS === "web" ||
    keyboardType === "numeric" ||
    keyboardType === "number-pad" ||
    keyboardType === "decimal-pad" ||
    keyboardType === "phone-pad";

  useEffect(() => {
    if (shouldUseControlled) return;
    const incoming = value ?? "";
    if (incoming !== lastTextRef.current) {
      lastTextRef.current = incoming;
      if (incoming === "") {
        if (inputRef.current?.clear) {
          inputRef.current.clear();
        }
        if (!isFocusedRef.current) {
          setSyncKey((k) => k + 1);
        }
      } else if (!isFocusedRef.current) {
        // Đồng bộ an toàn trên React Native Fabric khi đổi giá trị từ code (mở Modal sửa, điền nhanh, ...)
        setSyncKey((k) => k + 1);
      } else if (inputRef.current?.setNativeProps) {
        inputRef.current.setNativeProps({ text: incoming });
      }
    }
  }, [value, shouldUseControlled]);

  const handleChangeText = (text) => {
    lastTextRef.current = text;
    if (onChangeText) {
      onChangeText(text);
    }
  };

  const handleFocus = (e) => {
    isFocusedRef.current = true;
    if (onFocus) onFocus(e);
  };

  const handleBlur = (e) => {
    isFocusedRef.current = false;
    if (onBlur) onBlur(e);
  };

  if (shouldUseControlled) {
    return (
      <TextInput
        ref={inputRef}
        value={value}
        editable={editable}
        onChangeText={handleChangeText}
        onFocus={handleFocus}
        onBlur={handleBlur}
        keyboardType={keyboardType}
        autoCorrect={autoCorrect}
        spellCheck={spellCheck}
        {...rest}
      />
    );
  }

  return (
    <TextInput
      key={syncKey}
      ref={inputRef}
      defaultValue={value ?? defaultValue ?? ""}
      editable={editable}
      onChangeText={handleChangeText}
      onFocus={handleFocus}
      onBlur={handleBlur}
      keyboardType={keyboardType}
      autoCorrect={autoCorrect}
      spellCheck={spellCheck}
      {...rest}
    />
  );
}
