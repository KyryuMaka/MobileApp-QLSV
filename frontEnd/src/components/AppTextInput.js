import React, { useRef, useEffect, useState } from "react";
import { TextInput, Platform } from "react-native";

/**
 * AppTextInput: Hỗ trợ gõ Tiếng Việt (Telex / VNI) mượt mà trên iOS & Android.
 *
 * Hai nguyên nhân gốc khiến React Native Fabric trên iOS không gõ được Telex:
 * 1. Đặt `autoCorrect={false}` -> iOS gán `UITextAutocorrectionTypeNo`, TẮT LUÔN bộ gõ Telex
 *    tích hợp của Apple (gõ "aa" ra "aa" thay vì "â"). Do đó KHÔNG được ép `autoCorrect={false}`
 *    làm mặc định, mà để mặc định hệ thống (`UITextAutocorrectionTypeDefault`).
 * 2. Truyền `value` (hoặc `defaultValue` thay đổi theo từng phím) -> RN Fabric truyền `text` mới
 *    xuống `RCTTextInputComponentView` và ghi đè `attributedText`, cắt đứt phiên ghép dấu Telex.
 *    Giải pháp: đóng băng `defaultValue` trong `mountState.initialText` suốt lúc người dùng đang gõ,
 *    chỉ đồng bộ lại khi `value` thay đổi từ code (xóa tìm kiếm, mở Modal sửa mục khác, reset form).
 */
export default function AppTextInput({
  value,
  defaultValue,
  onChangeText,
  onFocus,
  onBlur,
  controlled = false,
  keyboardType = "default",
  autoCorrect,
  spellCheck,
  editable = true,
  ...rest
}) {
  const inputRef = useRef(null);
  const lastTextRef = useRef(value ?? defaultValue ?? "");
  const isFocusedRef = useRef(false);

  const [mountState, setMountState] = useState(() => ({
    key: 0,
    initialText: value ?? defaultValue ?? "",
  }));

  // Chỉ dùng controlled cho ô chỉ đọc, Web, hoặc ô số/mặt nạ tự định dạng (ngày sinh, SĐT)
  const shouldUseControlled =
    controlled ||
    !editable ||
    Platform.OS === "web" ||
    keyboardType === "numeric" ||
    keyboardType === "number-pad" ||
    keyboardType === "decimal-pad" ||
    keyboardType === "phone-pad";

  useEffect(() => {
    if (shouldUseControlled) {
      lastTextRef.current = value ?? "";
      return;
    }
    const incoming = value ?? "";
    if (incoming !== lastTextRef.current) {
      lastTextRef.current = incoming;
      if (incoming === "" && isFocusedRef.current) {
        // Xóa nhanh nội dung khi đang focus (VD: bấm nút X ở thanh tìm kiếm) mà không ẩn bàn phím
        if (inputRef.current?.clear) {
          inputRef.current.clear();
        }
      } else {
        // Đồng bộ an toàn khi code đổi giá trị (mở modal sửa, điền tự động, reset form)
        setMountState((prev) => ({
          key: prev.key + 1,
          initialText: incoming,
        }));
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

  // Chỉ truyền autoCorrect / spellCheck khi màn hình chủ động chỉ định (VD: ô mã SV, domain, URL)
  const imeProps = {};
  if (autoCorrect !== undefined) imeProps.autoCorrect = autoCorrect;
  if (spellCheck !== undefined) imeProps.spellCheck = spellCheck;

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
        {...imeProps}
        {...rest}
      />
    );
  }

  return (
    <TextInput
      key={mountState.key}
      ref={inputRef}
      defaultValue={mountState.initialText}
      editable={editable}
      onChangeText={handleChangeText}
      onFocus={handleFocus}
      onBlur={handleBlur}
      keyboardType={keyboardType}
      {...imeProps}
      {...rest}
    />
  );
}
