import { Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";

export const pickStudentPhoto = async (source = "library") => {
  try {
    if (source === "camera") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Cần quyền Camera",
          "Vui lòng cấp quyền sử dụng Camera trong Cài đặt điện thoại để chụp ảnh sinh viên."
        );
        return null;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.65,
        base64: true,
      });
      if (res.canceled || !res.assets?.[0]) return null;
      return res.assets[0];
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Cần quyền Thư viện ảnh",
        "Vui lòng cấp quyền truy cập Thư viện ảnh trong Cài đặt điện thoại để chọn ảnh sinh viên."
      );
      return null;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.75,
      base64: true,
    });
    if (res.canceled || !res.assets?.[0]) return null;
    return res.assets[0];
  } catch (err) {
    Alert.alert("Lỗi chọn ảnh", err?.message || "Không thể mở thư viện ảnh hoặc camera.");
    return null;
  }
};

export const promptPickStudentPhoto = (onAssetPicked) => {
  Alert.alert("Cập nhật ảnh sinh viên", "Chọn nguồn ảnh đại diện / ảnh thẻ sinh viên:", [
    {
      text: "Chọn từ thư viện ảnh",
      onPress: async () => {
        const asset = await pickStudentPhoto("library");
        if (asset) onAssetPicked(asset);
      },
    },
    {
      text: "Chụp ảnh mới",
      onPress: async () => {
        const asset = await pickStudentPhoto("camera");
        if (asset) onAssetPicked(asset);
      },
    },
    { text: "Hủy", style: "cancel" },
  ]);
};
