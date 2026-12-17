import React, { useRef, useEffect, useState } from "react";
import { TextInput, Platform } from "react-native";

/**
 * AppTextInput: Hỗ trợ gõ Tiếng Việt (Telex / VNI) ổn định 100% trên iOS Fabric & Android.
 *
 * Khắc phục đồng thời 3 lỗi gốc của React Native Fabric trên iOS:
 * 1. View Recycling Bug (`RCTTextInputComponentView::prepareForRecycle` không reset `autocorrectionType`):
 *    Luôn truyền rõ `autoCorrect={true}` cho mọi ô văn bản Tiếng Việt (trừ ô mật khẩu/email/URL/mã ASCII)
 *    để view tái chế không bao giờ bị kẹt ở `UITextAutocorrectionTypeNo` (trạng thái làm tắt Telex trên iOS).
 * 2. Controlled `value` / `defaultValue` thay đổi theo từng phím làm Fabric gọi `_setAttributedString:` đè lên
 *    vùng ghép dấu Telex -> Đóng băng `defaultValue` trong `mountState.initialText`.
 * 3. Stale-render Race Condition khi gõ Telex nhanh trên màn hình nặng (nhiều Modal):
 *    Trong lúc `isFocusedRef.current === true`, TUYỆT ĐỐI KHÔNG bao giờ remount (`key + 1`) hay ghi đè ngược
 *    văn bản từ prop `value` trễ nhịp (chỉ cho phép gọi `.clear()` khi code chủ động xóa về `""`).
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
  secureTextEntry = false,
  editable = true,
  ...rest
}) {
  const inputRef = useRef(null);
  const lastTextRef = useRef(value ?? defaultValue ?? "");
  const isFocusedRef = useRef(false);
  const recentTypedRef = useRef(new Set([value ?? defaultValue ?? ""]));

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
    if (incoming === lastTextRef.current) {
      return;
    }

    // Khi đang focus (người dùng đang gõ Tiếng Việt Telex/VNI):
    // KHÔNG BAO GIỜ remount hay ghi đè ngược từ stale render của component cha!
    if (isFocusedRef.current) {
      if (incoming === "" && inputRef.current?.clear) {
        lastTextRef.current = "";
        recentTypedRef.current.clear();
        inputRef.current.clear();
      }
      return;
    }

    // Nếu là render trễ nhịp từ phím vừa gõ ngay trước lúc blur -> bỏ qua
    if (recentTypedRef.current.has(incoming)) {
      return;
    }

    // Không focus -> đồng bộ an toàn khi code đổi giá trị (mở Modal sửa, chọn gợi ý, nạp dữ liệu)
    lastTextRef.current = incoming;
    recentTypedRef.current.clear();
    recentTypedRef.current.add(incoming);
    setMountState((prev) => ({
      key: prev.key + 1,
      initialText: incoming,
    }));
  }, [value, shouldUseControlled]);

  const handleChangeText = (text) => {
    lastTextRef.current = text;
    recentTypedRef.current.add(text);
    if (recentTypedRef.current.size > 30) {
      const first = recentTypedRef.current.values().next().value;
      recentTypedRef.current.delete(first);
    }
    if (onChangeText) {
      onChangeText(text);
    }
  };

  const handleFocus = (e) => {
    isFocusedRef.current = true;
    recentTypedRef.current.clear();
    recentTypedRef.current.add(lastTextRef.current);
    if (onFocus) onFocus(e);
  };

  const handleBlur = (e) => {
    isFocusedRef.current = false;
    if (onBlur) onBlur(e);
  };

  const isAsciiLikeField =
    secureTextEntry ||
    keyboardType === "email-address" ||
    keyboardType === "url" ||
    keyboardType === "numeric" ||
    keyboardType === "number-pad" ||
    keyboardType === "decimal-pad" ||
    keyboardType === "phone-pad";

  // Luôn truyền giá trị boolean tường minh để tránh lỗi recycle giữ lại UITextAutocorrectionTypeNo trên iOS Fabric
  const resolvedAutoCorrect =
    autoCorrect !== undefined ? autoCorrect : !isAsciiLikeField;

  const imeProps = { autoCorrect: resolvedAutoCorrect };
  if (spellCheck !== undefined) {
    imeProps.spellCheck = spellCheck;
  }

  if (shouldUseControlled) {
    return (
      <TextInput
        ref={inputRef}
        value={value}
        editable={editable}
        secureTextEntry={secureTextEntry}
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
      secureTextEntry={secureTextEntry}
      onChangeText={handleChangeText}
      onFocus={handleFocus}
      onBlur={handleBlur}
      keyboardType={keyboardType}
      {...imeProps}
      {...rest}
    />
  );
}
