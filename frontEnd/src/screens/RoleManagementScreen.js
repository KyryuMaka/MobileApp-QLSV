import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import TextInput from "../components/AppTextInput";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useBranding } from "../context/BrandingContext";
import AppLogo from "../components/AppLogo";
import {
  hasPermission,
  fetchUsers,
  fetchStudents,
  fetchLecturers,
  createUser,
  updateUserRole,
  toggleUserActive,
  resetUserPassword,
  deleteUser,
  fetchRolePermissions,
  toggleRolePermission,
  fetchAuditLogs,
  fetchEmailDomains,
  createEmailDomain,
  updateEmailDomain,
  setDefaultEmailDomain,
  deleteEmailDomain,
  uploadAppLogo,
  updateAppBranding,
  resetAppLogo,
} from "../services/api";

const ROLE_OPTIONS = [
  { key: "super_admin", label: "Super Admin (IT)", color: "bg-purple-100", text: "text-purple-700" },
  { key: "admin", label: "Admin (BCN Khoa)", color: "bg-blue-100", text: "text-blue-700" },
  { key: "lecturer", label: "Giảng viên / CVHT", color: "bg-indigo-100", text: "text-indigo-700" },
  { key: "student", label: "Sinh viên", color: "bg-emerald-100", text: "text-emerald-700" },
];

const getRoleMeta = (role) =>
  ROLE_OPTIONS.find((r) => r.key === role) || {
    key: role,
    label: role,
    color: "bg-slate-100",
    text: "text-slate-700",
  };

export default function RoleManagementScreen({ navigation }) {
  const { user } = useAuth();
  const { branding, setBranding, refreshBranding } = useBranding();
  const [activeTab, setActiveTab] = useState("users"); // users | permissions | settings | audit
  const [selectedRoleForMatrix, setSelectedRoleForMatrix] = useState("admin");
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const [users, setUsers] = useState([]);
  const [permDefs, setPermDefs] = useState([]);
  const [permMatrix, setPermMatrix] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [domains, setDomains] = useState([]);
  const [newDomain, setNewDomain] = useState("");
  const [newDomainLabel, setNewDomainLabel] = useState("");
  const [editDomainModalVisible, setEditDomainModalVisible] = useState(false);
  const [editingDomain, setEditingDomain] = useState(null);
  const [editDomainValue, setEditDomainValue] = useState("");
  const [editDomainLabel, setEditDomainLabel] = useState("");
  const [editDomainIsDefault, setEditDomainIsDefault] = useState(false);
  const [savingDomain, setSavingDomain] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [editBrandingModalVisible, setEditBrandingModalVisible] = useState(false);
  const [draftLogoUrl, setDraftLogoUrl] = useState("");
  const [draftExternalLogoUrl, setDraftExternalLogoUrl] = useState("");
  const [draftAppName, setDraftAppName] = useState("");
  const [draftShortName, setDraftShortName] = useState("");
  const [draftVersion, setDraftVersion] = useState("1.0.0");
  const [draftSchoolName, setDraftSchoolName] = useState("");
  const [draftFacultyName, setDraftFacultyName] = useState("");
  const [draftSubtitle, setDraftSubtitle] = useState("");
  const [draftSupportEmail, setDraftSupportEmail] = useState("");
  const [draftSupportPhone, setDraftSupportPhone] = useState("");
  const [draftAddress, setDraftAddress] = useState("");
  const [draftWebsite, setDraftWebsite] = useState("");
  const [draftCopyright, setDraftCopyright] = useState("");
  const [draftLogoShape, setDraftLogoShape] = useState("rounded");
  const [draftLogoFit, setDraftLogoFit] = useState("contain");
  const [draftLogoBg, setDraftLogoBg] = useState("#ffffff");
  const [savingBranding, setSavingBranding] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modal Tạo tài khoản mới
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [allStudents, setAllStudents] = useState([]);
  const [allLecturers, setAllLecturers] = useState([]);
  const [newRole, setNewRole] = useState("student");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("123");
  const [newDisplayName, setNewDisplayName] = useState("");
  const [linkedStudentId, setLinkedStudentId] = useState(null);
  const [linkedLecturerId, setLinkedLecturerId] = useState(null);

  const canManage = hasPermission(user?.role, "system.manage_roles");

  const loadAll = async () => {
    try {
      const [uList, rbac, logs, domList] = await Promise.all([
        fetchUsers(),
        fetchRolePermissions(),
        fetchAuditLogs(),
        fetchEmailDomains(),
      ]);
      setUsers(uList);
      setPermDefs(rbac.definitions);
      setPermMatrix(rbac.matrix);
      setAuditLogs(logs);
      setDomains(domList);
      refreshBranding();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", loadAll);
    loadAll();
    return unsubscribe;
  }, [navigation]);

  if (!canManage) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center p-6">
        <Ionicons name="lock-closed" size={44} color="#94a3b8" />
        <Text className="text-base font-bold text-slate-700 mt-3">
          Không có quyền truy cập
        </Text>
        <Text className="text-xs text-slate-500 text-center mt-1">
          Chức năng quản trị tài khoản & phân quyền chỉ dành cho Super Admin (Phòng IT).
        </Text>
      </View>
    );
  }

  const handleChangeRole = async (targetUser, newRole) => {
    if (targetUser.role === newRole) return;
    const res = await updateUserRole(targetUser.id, newRole, user?.id);
    if (!res.success) {
      Alert.alert("Bị chặn", res.message);
      return;
    }
    loadAll();
  };

  const handleToggleLock = (targetUser) => {
    Alert.alert(
      targetUser.isActive ? "Khóa tài khoản" : "Mở khóa tài khoản",
      `Bạn muốn ${targetUser.isActive ? "khóa" : "mở khóa"} tài khoản "${targetUser.username}"?`,
      [
        { text: "Hủy" },
        {
          text: "Xác nhận",
          onPress: async () => {
            const res = await toggleUserActive(targetUser.id, user?.id);
            if (!res.success) {
              Alert.alert("Bị chặn", res.message);
              return;
            }
            loadAll();
          },
        },
      ]
    );
  };

  const handleResetPassword = (targetUser) => {
    const isStudentAcc = Boolean(targetUser.studentId || targetUser.role === "student");
    const defaultPwd = isStudentAcc ? targetUser.code || targetUser.username : "123";
    Alert.alert(
      "Đặt lại mật khẩu",
      isStudentAcc
        ? `Đặt lại mật khẩu cho sinh viên "${targetUser.username}" về MSSV "${defaultPwd}"?`
        : `Đặt lại mật khẩu cho "${targetUser.username}" về mặc định "${defaultPwd}"?`,
      [
        { text: "Hủy" },
        {
          text: "Đặt lại",
          onPress: async () => {
            const res = await resetUserPassword(targetUser.id);
            if (!res.success) {
              Alert.alert("Bị chặn", res.message);
              return;
            }
            Alert.alert(
              "Thành công",
              res.message || `Mật khẩu của ${targetUser.username} đã đặt về "${res.defaultPassword || defaultPwd}".`
            );
            loadAll();
          },
        },
      ]
    );
  };

  const handleDeleteUser = (targetUser) => {
    Alert.alert(
      "Xác nhận xóa tài khoản",
      `Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản "${targetUser.username}" (${targetUser.name})?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa tài khoản",
          style: "destructive",
          onPress: async () => {
            const res = await deleteUser(targetUser.id, user?.id);
            if (!res.success) {
              Alert.alert("Bị chặn", res.message);
              return;
            }
            loadAll();
          },
        },
      ]
    );
  };

  const handleTogglePermission = async (permissionKey) => {
    const res = await toggleRolePermission(selectedRoleForMatrix, permissionKey, user?.id);
    if (!res.success) {
      Alert.alert("Thông báo", res.message);
      return;
    }
    loadAll();
  };

  const handleAddDomain = async () => {
    if (!newDomain.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập tên miền (VD: hutech.edu.vn).");
      return;
    }
    const res = await createEmailDomain({
      domain: newDomain.trim(),
      label: newDomainLabel.trim(),
    });
    if (!res.success) {
      Alert.alert("Không thể thêm domain", res.message);
      return;
    }
    setNewDomain("");
    setNewDomainLabel("");
    loadAll();
  };

  const handleSetDefaultDomain = async (dom) => {
    const res = await setDefaultEmailDomain(dom.id);
    if (!res.success) {
      Alert.alert("Lỗi", res.message);
      return;
    }
    loadAll();
  };

  const openEditDomainModal = (dom) => {
    setEditingDomain(dom);
    setEditDomainValue(dom.domain || "");
    setEditDomainLabel(dom.label || "");
    setEditDomainIsDefault(Boolean(dom.isDefault));
    setEditDomainModalVisible(true);
  };

  const handleSaveEditDomain = async () => {
    if (!editingDomain) return;
    if (!editDomainValue.trim()) {
      Alert.alert("Thiếu thông tin", "Tên miền không được để trống!");
      return;
    }
    setSavingDomain(true);
    try {
      const res = await updateEmailDomain(editingDomain.id, {
        domain: editDomainValue.trim(),
        label: editDomainLabel.trim(),
        isDefault: editDomainIsDefault,
      });
      if (!res.success) {
        Alert.alert("Không thể cập nhật domain", res.message);
        return;
      }
      setEditDomainModalVisible(false);
      setEditingDomain(null);
      Alert.alert("Thành công", `Đã cập nhật tên miền thành "@st.${res.domain?.domain || editDomainValue.trim()}".`);
      loadAll();
    } finally {
      setSavingDomain(false);
    }
  };

  const handleDeleteDomain = (dom) => {
    Alert.alert("Xóa tên miền", `Xóa domain "${dom.domain}" khỏi danh sách?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          const res = await deleteEmailDomain(dom.id);
          if (!res.success) {
            Alert.alert("Không thể xóa", res.message);
            return;
          }
          loadAll();
        },
      },
    ]);
  };

  // ================= CÀI ĐẶT IT: UPLOAD & CHỈNH SỬA LOGO =================
  const uploadSelectedAsset = async (asset) => {
    if (!asset?.base64) {
      Alert.alert("Lỗi ảnh", "Không đọc được dữ liệu ảnh đã chọn. Vui lòng thử ảnh khác.");
      return;
    }
    setUploadingLogo(true);
    try {
      const res = await uploadAppLogo({
        imageBase64: asset.base64,
        mimeType: asset.mimeType || "image/png",
      });
      if (!res.success) {
        Alert.alert("Tải logo thất bại", res.message);
        return;
      }
      if (res.branding) {
        setBranding(res.branding);
        setDraftLogoUrl(res.branding.logoUrl || "");
        setDraftExternalLogoUrl("");
      }
      Alert.alert("Thành công", "Đã lưu ảnh logo dạng mã Base64 trực tiếp vào MySQL (bảng app_info)!");
      loadAll();
    } finally {
      setUploadingLogo(false);
    }
  };

  const handlePickLogoFromLibrary = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Cần quyền Thư viện ảnh",
          "Vui lòng cấp quyền truy cập Thư viện ảnh trong Cài đặt điện thoại để tải logo lên."
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.65,
        base64: true,
      });
      if (!result.canceled && result.assets?.[0]) {
        await uploadSelectedAsset(result.assets[0]);
      }
    } catch (err) {
      Alert.alert("Lỗi chọn ảnh", err?.message || "Không thể mở thư viện ảnh.");
    }
  };

  const handleTakeLogoPhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Cần quyền Camera",
          "Vui lòng cấp quyền sử dụng Camera trong Cài đặt điện thoại."
        );
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.65,
        base64: true,
      });
      if (!result.canceled && result.assets?.[0]) {
        await uploadSelectedAsset(result.assets[0]);
      }
    } catch (err) {
      Alert.alert("Lỗi Camera", err?.message || "Không thể mở máy ảnh.");
    }
  };

  const openEditBrandingModal = () => {
    const curLogo = branding?.logoUrl || "";
    setDraftLogoUrl(curLogo);
    setDraftExternalLogoUrl(curLogo.startsWith("data:image/") ? "" : curLogo);
    setDraftAppName(branding?.appName || "Hệ thống Quản lý Sinh viên Khoa CNTT");
    setDraftShortName(branding?.shortName || "QLSV-CNTT");
    setDraftVersion(branding?.version || "1.0.0");
    setDraftSchoolName(branding?.schoolName || "Trường Đại Học");
    setDraftFacultyName(branding?.facultyName || "KHOA CÔNG NGHỆ THÔNG TIN");
    setDraftSubtitle(branding?.subtitle || "Hệ thống Quản lý & Học vụ Tích hợp");
    setDraftSupportEmail(branding?.supportEmail || "");
    setDraftSupportPhone(branding?.supportPhone || "");
    setDraftAddress(branding?.address || "");
    setDraftWebsite(branding?.website || "");
    setDraftCopyright(branding?.copyright || "");
    setDraftLogoShape(branding?.logoShape || "rounded");
    setDraftLogoFit(branding?.logoFit || "contain");
    setDraftLogoBg(branding?.logoBg || "#ffffff");
    setEditBrandingModalVisible(true);
  };

  const handleSaveBranding = async () => {
    setSavingBranding(true);
    try {
      const nextLogoUrl = draftExternalLogoUrl.trim()
        ? draftExternalLogoUrl.trim()
        : draftLogoUrl;
      const res = await updateAppBranding({
        appName: draftAppName.trim() || "Hệ thống Quản lý Sinh viên Khoa CNTT",
        shortName: draftShortName.trim() || "QLSV-CNTT",
        version: draftVersion.trim() || "1.0.0",
        logoUrl: nextLogoUrl,
        schoolName: draftSchoolName.trim() || "Trường Đại Học",
        facultyName: draftFacultyName.trim() || "KHOA CÔNG NGHỆ THÔNG TIN",
        subtitle: draftSubtitle.trim() || "Hệ thống Quản lý & Học vụ Tích hợp",
        supportEmail: draftSupportEmail.trim(),
        supportPhone: draftSupportPhone.trim(),
        address: draftAddress.trim(),
        website: draftWebsite.trim(),
        copyright: draftCopyright.trim(),
        logoShape: draftLogoShape,
        logoFit: draftLogoFit,
        logoBg: draftLogoBg,
      });
      if (!res.success) {
        Alert.alert("Không thể lưu", res.message);
        return;
      }
      if (res.branding) {
        setBranding(res.branding);
      }
      setEditBrandingModalVisible(false);
      Alert.alert("Thành công", "Đã lưu thông tin ứng dụng & logo vào bảng app_info!");
      loadAll();
    } finally {
      setSavingBranding(false);
    }
  };

  const handleResetLogo = () => {
    Alert.alert(
      "Khôi phục logo mặc định",
      "Xóa ảnh logo đã tải lên và quay về biểu tượng mặc định?",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Khôi phục",
          style: "destructive",
          onPress: async () => {
            const res = await resetAppLogo();
            if (!res.success) {
              Alert.alert("Lỗi", res.message);
              return;
            }
            if (res.branding) {
              setBranding(res.branding);
              setDraftLogoUrl("");
            }
            Alert.alert("Thành công", "Đã khôi phục logo mặc định.");
            loadAll();
          },
        },
      ]
    );
  };

  const openCreateAccountModal = async () => {
    const [stus, lecs] = await Promise.all([fetchStudents(), fetchLecturers()]);
    setAllStudents(stus);
    setAllLecturers(lecs);
    setNewRole("student");
    setNewUsername("");
    setNewPassword("");
    setNewDisplayName("");
    setLinkedStudentId(null);
    setLinkedLecturerId(null);
    setCreateModalVisible(true);
  };

  const handleCreateAccount = async () => {
    const resolvedPassword =
      newPassword.trim() || (newRole === "student" ? newUsername.trim() : "123");
    const res = await createUser(
      {
        username: newUsername,
        password: resolvedPassword,
        role: newRole,
        studentId: newRole === "student" ? linkedStudentId : null,
        lecturerId: newRole === "lecturer" || newRole === "admin" ? linkedLecturerId : null,
        displayName: newDisplayName,
      },
      user?.id
    );
    if (!res.success) {
      Alert.alert("Không thể tạo tài khoản", res.message);
      return;
    }
    setCreateModalVisible(false);
    Alert.alert(
      "Thành công",
      `Đã cấp tài khoản "${res.user.username}" (${res.user.role})!\nMật khẩu mặc định: ${res.defaultPassword || resolvedPassword}`
    );
    loadAll();
  };

  if (loading) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-slate-50"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      {/* Header banner IT */}
      <View className="bg-slate-900 px-4 py-4">
        <View className="flex-row items-center">
          <View className="w-10 h-10 bg-purple-600 rounded-xl items-center justify-center mr-3">
            <Ionicons name="shield-checkmark" size={22} color="#ffffff" />
          </View>
          <View className="flex-1">
            <Text className="text-white font-bold text-sm">
              Trung Tâm Quản Trị IT & Phân Quyền (RBAC)
            </Text>
            <Text className="text-slate-400 text-[11px] mt-0.5">
              Cấp vai trò, khóa/mở tài khoản, bật tắt quyền & truy vết hệ thống
            </Text>
          </View>
        </View>

        {/* 4 Tab nội bộ */}
        <View className="flex-row bg-slate-800 p-1 rounded-xl mt-3">
          {[
            { key: "users", label: "Tài khoản", icon: "people-outline" },
            { key: "permissions", label: "Quyền", icon: "options-outline" },
            { key: "settings", label: "Cài đặt IT", icon: "settings-outline" },
            { key: "audit", label: "Nhật ký", icon: "time-outline" },
          ].map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor: active ? "#9333ea" : "transparent",
                }}
              >
                <Ionicons
                  name={tab.icon}
                  size={13}
                  color={active ? "#ffffff" : "#94a3b8"}
                />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    marginLeft: 3,
                    color: active ? "#ffffff" : "#94a3b8",
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {/* TAB 1: QUẢN LÝ TÀI KHOẢN & ĐỔI VAI TRÒ */}
        {activeTab === "users" && (
          <View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={openCreateAccountModal}
              style={{
                backgroundColor: "#7c3aed",
                paddingVertical: 13,
                paddingHorizontal: 16,
                borderRadius: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 12,
              }}
            >
              <Ionicons name="person-add" size={18} color="#ffffff" />
              <Text style={{ color: "#ffffff", fontWeight: "800", fontSize: 13, marginLeft: 8 }}>
                Tạo Tài Khoản Mới (Cấp cho SV / GV / IT)
              </Text>
            </TouchableOpacity>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#ffffff",
                borderWidth: 1,
                borderColor: "#e2e8f0",
                borderRadius: 14,
                paddingHorizontal: 12,
                paddingVertical: 9,
                marginBottom: 10,
              }}
            >
              <Ionicons name="search" size={16} color="#64748b" />
              <TextInput
                value={userSearch}
                onChangeText={setUserSearch}
                placeholder="Tìm tài khoản theo tên hoặc username..."
                placeholderTextColor="#94a3b8"
                style={{ flex: 1, marginLeft: 8, fontSize: 13, color: "#0f172a" }}
              />
              {userSearch.length > 0 && (
                <TouchableOpacity onPress={() => setUserSearch("")}>
                  <Ionicons name="close-circle" size={16} color="#94a3b8" />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {[
                { key: "all", label: `Tất cả (${users.length})` },
                ...ROLE_OPTIONS,
              ].map((opt) => {
                const active = roleFilter === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setRoleFilter(opt.key)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 9999,
                      marginRight: 6,
                      backgroundColor: active ? "#7c3aed" : "#ffffff",
                      borderWidth: 1,
                      borderColor: active ? "#7c3aed" : "#e2e8f0",
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#ffffff" : "#475569" }}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {users
              .filter((u) => {
                const q = userSearch.trim().toLowerCase();
                const matchText =
                  !q ||
                  u.name.toLowerCase().includes(q) ||
                  u.username.toLowerCase().includes(q);
                const matchRole = roleFilter === "all" || u.role === roleFilter;
                return matchText && matchRole;
              })
              .map((u) => {
            const roleMeta = getRoleMeta(u.role);
            const isSelf = u.id === user?.id;
            return (
              <View
                key={u.id}
                className="bg-white p-4 rounded-2xl mb-3 border border-slate-100 shadow-sm"
              >
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-2">
                    <View className="flex-row items-center">
                      <Text className="text-sm font-bold text-slate-800">{u.name}</Text>
                      {isSelf && (
                        <Text className="text-[10px] font-bold text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded ml-1.5">
                          Bạn
                        </Text>
                      )}
                    </View>
                    <Text className="text-xs text-slate-500 mt-0.5">
                      Username: <Text className="font-bold text-slate-700">{u.username}</Text>
                    </Text>
                  </View>

                  <View className={`px-2.5 py-1 rounded-full ${roleMeta.color}`}>
                    <Text className={`text-[10px] font-bold ${roleMeta.text}`}>
                      {roleMeta.label}
                    </Text>
                  </View>
                </View>

                {/* Chọn vai trò nhanh */}
                <Text className="text-[11px] font-semibold text-slate-400 uppercase mt-3 mb-1.5">
                  Điều chỉnh vai trò
                </Text>
                <View className="flex-row flex-wrap">
                  {ROLE_OPTIONS.map((opt) => {
                    const selected = u.role === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        onPress={() => handleChangeRole(u, opt.key)}
                        className={`px-2.5 py-1.5 rounded-lg mr-1.5 mb-1.5 border ${
                          selected
                            ? "bg-purple-600 border-purple-600"
                            : "bg-slate-50 border-slate-200"
                        }`}
                      >
                        <Text
                          className={`text-[11px] font-semibold ${
                            selected ? "text-white" : "text-slate-600"
                          }`}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Hành động khóa / reset mật khẩu */}
                <View className="flex-row mt-2.5 pt-2.5 border-t border-slate-100">
                  <TouchableOpacity
                    onPress={() => handleToggleLock(u)}
                    className={`flex-1 py-2 rounded-xl flex-row items-center justify-center mr-2 border ${
                      u.isActive
                        ? "bg-rose-50 border-rose-200"
                        : "bg-emerald-50 border-emerald-200"
                    }`}
                  >
                    <Ionicons
                      name={u.isActive ? "lock-closed-outline" : "lock-open-outline"}
                      size={14}
                      color={u.isActive ? "#e11d48" : "#059669"}
                    />
                    <Text
                      className={`text-xs font-bold ml-1 ${
                        u.isActive ? "text-rose-600" : "text-emerald-700"
                      }`}
                    >
                      {u.isActive ? "Khóa tài khoản" : "Mở khóa"}
                    </Text>
                  </TouchableOpacity>

                  {((u.role === "student" && hasPermission(user?.role, "student.reset_password")) ||
                    (u.role === "lecturer" && hasPermission(user?.role, "lecturer.reset_password")) ||
                    ((u.role === "admin" || u.role === "super_admin") &&
                      hasPermission(user?.role, "system.manage_roles"))) && (
                    <TouchableOpacity
                      onPress={() => handleResetPassword(u)}
                      className="flex-1 py-2 rounded-xl flex-row items-center justify-center bg-slate-100"
                    >
                      <Ionicons name="key-outline" size={14} color="#475569" />
                      <Text className="text-xs font-bold text-slate-700 ml-1">
                        Reset MK
                      </Text>
                    </TouchableOpacity>
                  )}

                  {!isSelf && (
                    <TouchableOpacity
                      onPress={() => handleDeleteUser(u)}
                      style={{
                        marginLeft: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 12,
                        backgroundColor: "#fff1f2",
                        borderWidth: 1,
                        borderColor: "#fecdd3",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Ionicons name="trash-outline" size={15} color="#e11d48" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })}
          </View>
        )}

        {/* TAB 2: MA TRẬN QUYỀN CHI TIẾT (RBAC) */}
        {activeTab === "permissions" && (
          <View>
            <Text className="text-xs text-slate-500 mb-2">
              Chọn vai trò để bật/tắt quyền thao tác (áp dụng ngay trên toàn ứng dụng):
            </Text>
            <View className="flex-row flex-wrap mb-3">
              {ROLE_OPTIONS.map((opt) => {
                const isActive = selectedRoleForMatrix === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setSelectedRoleForMatrix(opt.key)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 9999,
                      marginRight: 8,
                      marginBottom: 8,
                      backgroundColor: isActive ? "#9333ea" : "#ffffff",
                      borderWidth: 1,
                      borderColor: isActive ? "#9333ea" : "#e2e8f0",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: isActive ? "#ffffff" : "#475569",
                      }}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {Array.from(new Set(permDefs.map((p) => p.group))).map((groupName) => {
              const groupPerms = permDefs.filter((p) => p.group === groupName);
              const isSystemGroup = groupName.includes("Phân quyền");
              return (
                <View key={groupName} className="mb-3.5">
                  <View className="flex-row items-center justify-between mb-1.5 px-1">
                    <Text
                      className={`text-xs font-extrabold uppercase tracking-wider ${
                        isSystemGroup ? "text-purple-700" : "text-slate-500"
                      }`}
                    >
                      {groupName}
                    </Text>
                    {isSystemGroup && (
                      <Text className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                        Quyền nhạy cảm
                      </Text>
                    )}
                  </View>

                  <View
                    className={`bg-white rounded-2xl border shadow-sm overflow-hidden ${
                      isSystemGroup ? "border-purple-200" : "border-slate-100"
                    }`}
                  >
                    {groupPerms.map((perm, idx) => {
                      const rule = permMatrix.find(
                        (rp) =>
                          rp.role === selectedRoleForMatrix &&
                          rp.permissionKey === perm.key
                      );
                      const enabled =
                        selectedRoleForMatrix === "super_admin"
                          ? true
                          : Boolean(rule?.allowed);
                      return (
                        <View
                          key={perm.key}
                          className={`px-4 py-3 flex-row items-center justify-between ${
                            idx > 0 ? "border-t border-slate-100" : ""
                          }`}
                        >
                          <View className="flex-1 pr-3">
                            <Text className="text-xs font-bold text-slate-800">
                              {perm.label}
                            </Text>
                            <Text className="text-[11px] text-slate-400 mt-0.5">
                              {perm.key}
                            </Text>
                          </View>
                          <Switch
                            value={enabled}
                            disabled={selectedRoleForMatrix === "super_admin"}
                            onValueChange={() => handleTogglePermission(perm.key)}
                            trackColor={{ false: "#e2e8f0", true: "#a855f7" }}
                            thumbColor="#ffffff"
                          />
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* TAB 3: CÀI ĐẶT IT (LOGO THƯƠNG HIỆU & DANH SÁCH DOMAIN EMAIL PHẦN MỀM) */}
        {activeTab === "settings" && (
          <View>
            {/* 1. CẤU HÌNH LOGO & NHẬN DIỆN PHẦN MỀM */}
            <View className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-3">
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <Text className="text-xs font-extrabold text-slate-500 uppercase">
                  Logo & Nhận Diện Phần Mềm
                </Text>
                {branding?.logoUrl ? (
                  <View style={{ backgroundColor: "#ecfdf5", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 9999 }}>
                    <Text style={{ fontSize: 10, fontWeight: "700", color: "#059669" }}>
                      Đã tùy chỉnh
                    </Text>
                  </View>
                ) : (
                  <View style={{ backgroundColor: "#f1f5f9", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 9999 }}>
                    <Text style={{ fontSize: 10, fontWeight: "700", color: "#64748b" }}>
                      Mặc định
                    </Text>
                  </View>
                )}
              </View>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: "#f8fafc",
                  borderWidth: 1,
                  borderColor: "#e2e8f0",
                  borderRadius: 16,
                  padding: 12,
                  marginBottom: 12,
                }}
              >
                <AppLogo branding={branding} size={68} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 11, fontWeight: "700", color: "#64748b" }}>
                    {branding?.schoolName || "Trường Đại Học"}
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: "800", color: "#0f172a", marginTop: 1 }}>
                    {branding?.facultyName || "KHOA CÔNG NGHỆ THÔNG TIN"}
                  </Text>
                  <Text style={{ fontSize: 11, color: "#64748b", marginTop: 2 }} numberOfLines={2}>
                    {branding?.subtitle || "Hệ thống Quản lý & Học vụ Tích hợp"}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: "row", marginBottom: 8 }}>
                <TouchableOpacity
                  disabled={uploadingLogo}
                  onPress={handlePickLogoFromLibrary}
                  style={{
                    flex: 1,
                    backgroundColor: uploadingLogo ? "#a78bfa" : "#7c3aed",
                    paddingVertical: 10,
                    paddingHorizontal: 10,
                    borderRadius: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 8,
                  }}
                >
                  {uploadingLogo ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Ionicons name="cloud-upload-outline" size={16} color="#ffffff" />
                      <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 5 }}>
                        Tải ảnh logo
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={uploadingLogo}
                  onPress={handleTakeLogoPhoto}
                  style={{
                    backgroundColor: "#eff6ff",
                    borderWidth: 1,
                    borderColor: "#bfdbfe",
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="camera-outline" size={16} color="#2563eb" />
                  <Text style={{ color: "#2563eb", fontWeight: "700", fontSize: 12, marginLeft: 5 }}>
                    Chụp ảnh
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity
                  onPress={openEditBrandingModal}
                  style={{
                    flex: 1,
                    backgroundColor: "#fef3c7",
                    borderWidth: 1,
                    borderColor: "#fde68a",
                    paddingVertical: 10,
                    borderRadius: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: branding?.logoUrl ? 8 : 0,
                  }}
                >
                  <Ionicons name="create-outline" size={15} color="#b45309" />
                  <Text style={{ color: "#b45309", fontWeight: "700", fontSize: 12, marginLeft: 5 }}>
                    Chỉnh sửa Logo & Tên
                  </Text>
                </TouchableOpacity>

                {Boolean(branding?.logoUrl) && (
                  <TouchableOpacity
                    onPress={handleResetLogo}
                    style={{
                      backgroundColor: "#fff1f2",
                      borderWidth: 1,
                      borderColor: "#fecdd3",
                      paddingVertical: 10,
                      paddingHorizontal: 12,
                      borderRadius: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons name="refresh-outline" size={15} color="#e11d48" />
                    <Text style={{ color: "#e11d48", fontWeight: "700", fontSize: 12, marginLeft: 4 }}>
                      Mặc định
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* 2. CẤU HÌNH DOMAIN EMAIL SINH VIÊN */}
            <View className="bg-purple-50 border border-purple-200 rounded-2xl p-4 mb-3">
              <Text className="text-xs font-extrabold text-purple-800 uppercase">
                Cấu hình Domain Email Sinh Viên
              </Text>
              <Text className="text-xs text-purple-700 mt-1">
                Công thức tự sinh email khi tạo sinh viên:{" "}
                <Text className="font-bold">Tên + MSSV + @st.&lt;domain&gt;</Text>
              </Text>
              <Text className="text-xs text-purple-900 font-bold mt-1.5">
                Ví dụ đang áp dụng: ansv007@st.
                {domains.find((d) => d.isDefault)?.domain || "university.edu.vn"}
              </Text>
            </View>

            {/* Form thêm domain mới */}
            <View className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-3">
              <Text className="text-xs font-extrabold text-slate-500 uppercase mb-2">
                Thêm tên miền vào Domain List
              </Text>
              <TextInput
                value={newDomain}
                onChangeText={setNewDomain}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="VD: university.edu.vn hoặc fit.edu.vn"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 13,
                  marginBottom: 8,
                }}
              />
              <TextInput
                value={newDomainLabel}
                onChangeText={setNewDomainLabel}
                placeholder="Mô tả tên miền (tùy chọn)"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 13,
                  marginBottom: 10,
                }}
              />
              <TouchableOpacity
                onPress={handleAddDomain}
                style={{
                  backgroundColor: "#7c3aed",
                  paddingVertical: 11,
                  borderRadius: 12,
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="add-circle-outline" size={16} color="#ffffff" />
                <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 12, marginLeft: 6 }}>
                  Thêm vào danh sách Domain
                </Text>
              </TouchableOpacity>
            </View>

            {/* Danh sách Domain */}
            <Text className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-2 ml-1">
              Danh sách Domain ({domains.length})
            </Text>
            {domains.map((dom) => (
              <View
                key={dom.id}
                style={{
                  backgroundColor: "#ffffff",
                  padding: 14,
                  borderRadius: 16,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: dom.isDefault ? "#9333ea" : "#f1f5f9",
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: "800", color: "#0f172a" }}>
                      @st.{dom.domain}
                    </Text>
                    <Text style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                      {dom.label || dom.domain}
                    </Text>
                  </View>

                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    {dom.isDefault ? (
                      <View
                        style={{
                          backgroundColor: "#f3e8ff",
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 9999,
                          marginRight: 6,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: "800", color: "#7e22ce" }}>
                          ĐANG ÁP DỤNG
                        </Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        onPress={() => handleSetDefaultDomain(dom)}
                        style={{
                          backgroundColor: "#eff6ff",
                          borderWidth: 1,
                          borderColor: "#bfdbfe",
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 10,
                          marginRight: 6,
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: "700", color: "#2563eb" }}>
                          Mặc định
                        </Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      onPress={() => openEditDomainModal(dom)}
                      style={{
                        backgroundColor: "#fef3c7",
                        borderWidth: 1,
                        borderColor: "#fde68a",
                        paddingHorizontal: 8,
                        paddingVertical: 6,
                        borderRadius: 10,
                        marginRight: dom.isDefault ? 0 : 6,
                        flexDirection: "row",
                        alignItems: "center",
                      }}
                    >
                      <Ionicons name="pencil-outline" size={13} color="#b45309" />
                      <Text style={{ fontSize: 11, fontWeight: "700", color: "#b45309", marginLeft: 3 }}>
                        Sửa
                      </Text>
                    </TouchableOpacity>

                    {!dom.isDefault && (
                      <TouchableOpacity
                        onPress={() => handleDeleteDomain(dom)}
                        style={{
                          backgroundColor: "#fff1f2",
                          borderWidth: 1,
                          borderColor: "#fecdd3",
                          padding: 6,
                          borderRadius: 10,
                        }}
                      >
                        <Ionicons name="trash-outline" size={14} color="#e11d48" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* TAB 4: NHẬT KÝ HỆ THỐNG (AUDIT LOGS) */}
        {activeTab === "audit" &&
          auditLogs.map((log) => (
            <View
              key={log.id}
              className="bg-white p-3.5 rounded-2xl mb-2.5 border border-slate-100 shadow-sm"
            >
              <View className="flex-row items-center justify-between mb-1">
                <Text className="text-[10px] font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                  {log.action}
                </Text>
                <Text className="text-[11px] text-slate-400">{log.createdAt}</Text>
              </View>
              <Text className="text-xs font-semibold text-slate-800 mt-1">
                {log.detail}
              </Text>
              <Text className="text-[11px] text-slate-400 mt-1">
                Thực hiện bởi: {log.actorName} ({log.actorUsername})
              </Text>
            </View>
          ))}
      </ScrollView>

      {/* Modal Tạo Tài Khoản Mới */}
      <Modal
        visible={createModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
        >
          <View
            style={{
              backgroundColor: "#ffffff",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 20,
              maxHeight: "88%",
            }}
          >
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 }}>
                Cấp Tài Khoản Đăng Nhập Mới
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Chọn vai trò
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {ROLE_OPTIONS.map((opt) => {
                  const active = newRole === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => {
                        setNewRole(opt.key);
                        setLinkedStudentId(null);
                        setLinkedLecturerId(null);
                        setNewPassword(opt.key === "student" ? "" : "123");
                      }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 10,
                        marginRight: 8,
                        marginBottom: 8,
                        backgroundColor: active ? "#7c3aed" : "#f1f5f9",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "700",
                          color: active ? "#ffffff" : "#475569",
                        }}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Gắn hồ sơ Sinh viên chưa có tài khoản */}
              {newRole === "student" && (
                <View style={{ marginBottom: 12 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                    Liên kết hồ sơ Sinh viên (tự điền MSSV)
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                    {allStudents
                      .filter((s) => !users.some((u) => u.studentId === s.id))
                      .map((s) => {
                        const active = linkedStudentId === s.id;
                        return (
                          <TouchableOpacity
                            key={s.id}
                            onPress={() => {
                              setLinkedStudentId(s.id);
                              setNewUsername(s.studentCode);
                              setNewDisplayName(s.fullName);
                              setNewPassword(s.studentCode);
                            }}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 7,
                              borderRadius: 10,
                              marginRight: 6,
                              marginBottom: 6,
                              borderWidth: 1,
                              borderColor: active ? "#7c3aed" : "#e2e8f0",
                              backgroundColor: active ? "#f3e8ff" : "#ffffff",
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: "700",
                                color: active ? "#6b21a8" : "#334155",
                              }}
                            >
                              {s.studentCode} - {s.fullName}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                  </View>
                </View>
              )}

              {/* Gắn hồ sơ Giảng viên chưa có tài khoản */}
              {(newRole === "lecturer" || newRole === "admin") && (
                <View style={{ marginBottom: 12 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                    Liên kết hồ sơ Giảng viên (tùy chọn)
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                    {allLecturers
                      .filter((l) => !users.some((u) => u.lecturerId === l.id))
                      .map((l) => {
                        const active = linkedLecturerId === l.id;
                        return (
                          <TouchableOpacity
                            key={l.id}
                            onPress={() => {
                              setLinkedLecturerId(l.id);
                              setNewUsername(l.lecturerCode.toLowerCase());
                              setNewDisplayName(l.displayName);
                            }}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 7,
                              borderRadius: 10,
                              marginRight: 6,
                              marginBottom: 6,
                              borderWidth: 1,
                              borderColor: active ? "#7c3aed" : "#e2e8f0",
                              backgroundColor: active ? "#f3e8ff" : "#ffffff",
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: "700",
                                color: active ? "#6b21a8" : "#334155",
                              }}
                            >
                              {l.lecturerCode} - {l.displayName}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                  </View>
                </View>
              )}

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Tên đăng nhập (Username) *
              </Text>
              <TextInput
                value={newUsername}
                onChangeText={setNewUsername}
                autoCapitalize="none"
                placeholder="VD: SV004 hoặc gv_nam"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  marginBottom: 12,
                }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Tên hiển thị (nếu không liên kết hồ sơ)
              </Text>
              <TextInput
                value={newDisplayName}
                onChangeText={setNewDisplayName}
                placeholder="VD: Trần Minh IT"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  marginBottom: 12,
                }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Mật khẩu khởi tạo {newRole === "student" ? "(Để trống sẽ tự lấy MSSV)" : "*"}
              </Text>
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder={newRole === "student" ? "Mặc định: MSSV của sinh viên" : "Mặc định: 123"}
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  marginBottom: 16,
                }}
              />

              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity
                  onPress={() => setCreateModalVisible(false)}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: "#f1f5f9",
                    alignItems: "center",
                    marginRight: 8,
                  }}
                >
                  <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleCreateAccount}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: "#7c3aed",
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>Tạo tài khoản</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL CHỈNH SỬA DOMAIN EMAIL */}
      <Modal
        visible={editDomainModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditDomainModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{
            flex: 1,
            backgroundColor: "rgba(15,23,42,0.5)",
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: "#ffffff",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 20,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a" }}>
                Chỉnh sửa tên miền Email
              </Text>
              <TouchableOpacity onPress={() => setEditDomainModalVisible(false)}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View
              style={{
                backgroundColor: "#f5f3ff",
                borderWidth: 1,
                borderColor: "#ddd6fe",
                borderRadius: 12,
                padding: 10,
                marginBottom: 12,
              }}
            >
              <Text style={{ fontSize: 11, color: "#6d28d9" }}>
                Xem trước định dạng email sinh viên:
              </Text>
              <Text style={{ fontSize: 13, fontWeight: "800", color: "#5b21b6", marginTop: 2 }}>
                ansv007@st.
                {(editDomainValue || "university.edu.vn")
                  .trim()
                  .toLowerCase()
                  .replace(/^@?(st\.)?/i, "")}
              </Text>
            </View>

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Tên miền (Domain) *
            </Text>
            <TextInput
              value={editDomainValue}
              onChangeText={setEditDomainValue}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="VD: university.edu.vn"
              style={{
                borderWidth: 1,
                borderColor: "#cbd5e1",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                marginBottom: 12,
              }}
            />

            <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
              Mô tả tên miền (Tiếng Việt)
            </Text>
            <TextInput
              value={editDomainLabel}
              onChangeText={setEditDomainLabel}
              placeholder="VD: Tên miền chính Trường Đại học"
              style={{
                borderWidth: 1,
                borderColor: "#cbd5e1",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                marginBottom: 12,
              }}
            />

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: "#f8fafc",
                borderWidth: 1,
                borderColor: "#e2e8f0",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                marginBottom: 16,
              }}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ fontSize: 12, fontWeight: "700", color: "#0f172a" }}>
                  Đặt làm tên miền mặc định
                </Text>
                <Text style={{ fontSize: 11, color: "#64748b", marginTop: 1 }}>
                  {editingDomain?.isDefault
                    ? "Tên miền này đang được áp dụng mặc định"
                    : "Tự động áp dụng cho biểu mẫu thêm sinh viên"}
                </Text>
              </View>
              <Switch
                value={editDomainIsDefault}
                disabled={Boolean(editingDomain?.isDefault)}
                onValueChange={setEditDomainIsDefault}
                trackColor={{ false: "#cbd5e1", true: "#a855f7" }}
                thumbColor="#ffffff"
              />
            </View>

            <View style={{ flexDirection: "row" }}>
              <TouchableOpacity
                onPress={() => setEditDomainModalVisible(false)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: "#f1f5f9",
                  alignItems: "center",
                  marginRight: 8,
                }}
              >
                <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={savingDomain}
                onPress={handleSaveEditDomain}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: savingDomain ? "#a78bfa" : "#7c3aed",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontWeight: "700", color: "#ffffff" }}>
                  {savingDomain ? "Đang lưu..." : "Lưu thay đổi"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL CHỈNH SỬA LOGO & THƯƠNG HIỆU PHẦN MỀM */}
      <Modal
        visible={editBrandingModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditBrandingModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{
            flex: 1,
            backgroundColor: "rgba(15,23,42,0.5)",
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: "#ffffff",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 20,
              maxHeight: "90%",
            }}
          >
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a" }}>
                  Chỉnh sửa Logo & Thương hiệu
                </Text>
                <TouchableOpacity onPress={() => setEditBrandingModalVisible(false)}>
                  <Ionicons name="close" size={22} color="#64748b" />
                </TouchableOpacity>
              </View>

              {/* Xem trước trực tiếp */}
              <View
                style={{
                  alignItems: "center",
                  backgroundColor: "#f8fafc",
                  borderWidth: 1,
                  borderColor: "#e2e8f0",
                  borderRadius: 16,
                  padding: 16,
                  marginBottom: 12,
                }}
              >
                <AppLogo
                  branding={{
                    logoUrl: draftExternalLogoUrl.trim() || draftLogoUrl,
                    logoShape: draftLogoShape,
                    logoFit: draftLogoFit,
                    logoBg: draftLogoBg,
                  }}
                  size={80}
                />
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#64748b", marginTop: 8 }}>
                  {draftSchoolName || "Trường Đại Học"}
                </Text>
                <Text style={{ fontSize: 14, fontWeight: "900", color: "#0f172a", marginTop: 2, textAlign: "center" }}>
                  {draftFacultyName || "KHOA CÔNG NGHỆ THÔNG TIN"}
                </Text>
                <Text style={{ fontSize: 11, color: "#64748b", marginTop: 2, textAlign: "center" }}>
                  {draftSubtitle || "Hệ thống Quản lý & Học vụ Tích hợp"}
                </Text>

                <TouchableOpacity
                  disabled={uploadingLogo}
                  onPress={handlePickLogoFromLibrary}
                  style={{
                    marginTop: 10,
                    backgroundColor: "#f3e8ff",
                    borderWidth: 1,
                    borderColor: "#d8b4fe",
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 10,
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <Ionicons name="image-outline" size={14} color="#7c3aed" />
                  <Text style={{ fontSize: 11, fontWeight: "700", color: "#7c3aed", marginLeft: 5 }}>
                    {uploadingLogo ? "Đang tải ảnh..." : "Chọn / Cắt lại ảnh từ máy"}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Kiểu khung bo góc */}
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Kiểu khung Logo
              </Text>
              <View style={{ flexDirection: "row", marginBottom: 12 }}>
                {[
                  { key: "rounded", label: "Bo góc" },
                  { key: "circle", label: "Hình tròn" },
                  { key: "square", label: "Hình vuông" },
                ].map((opt) => {
                  const active = draftLogoShape === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => setDraftLogoShape(opt.key)}
                      style={{
                        flex: 1,
                        paddingVertical: 8,
                        borderRadius: 10,
                        marginRight: opt.key !== "square" ? 6 : 0,
                        alignItems: "center",
                        borderWidth: 1,
                        borderColor: active ? "#7c3aed" : "#e2e8f0",
                        backgroundColor: active ? "#f3e8ff" : "#ffffff",
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#6b21a8" : "#475569" }}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Chế độ co giãn ảnh */}
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Hiển thị ảnh trong khung
              </Text>
              <View style={{ flexDirection: "row", marginBottom: 12 }}>
                {[
                  { key: "contain", label: "Vừa khung (Không cắt)" },
                  { key: "cover", label: "Phủ kín khung" },
                ].map((opt) => {
                  const active = draftLogoFit === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => setDraftLogoFit(opt.key)}
                      style={{
                        flex: 1,
                        paddingVertical: 8,
                        borderRadius: 10,
                        marginRight: opt.key === "contain" ? 6 : 0,
                        alignItems: "center",
                        borderWidth: 1,
                        borderColor: active ? "#7c3aed" : "#e2e8f0",
                        backgroundColor: active ? "#f3e8ff" : "#ffffff",
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#6b21a8" : "#475569" }}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Màu nền khung */}
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Màu nền khung Logo
              </Text>
              <View style={{ flexDirection: "row", marginBottom: 12 }}>
                {[
                  { key: "#ffffff", label: "Trắng" },
                  { key: "#2563eb", label: "Xanh" },
                  { key: "#0f172a", label: "Tối" },
                  { key: "transparent", label: "Trong suốt" },
                ].map((opt, idx) => {
                  const active = draftLogoBg === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => setDraftLogoBg(opt.key)}
                      style={{
                        flex: 1,
                        paddingVertical: 8,
                        borderRadius: 10,
                        marginRight: idx < 3 ? 6 : 0,
                        alignItems: "center",
                        borderWidth: 1,
                        borderColor: active ? "#7c3aed" : "#e2e8f0",
                        backgroundColor: active ? "#f3e8ff" : "#ffffff",
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#6b21a8" : "#475569" }}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Tên ứng dụng (Tiếng Việt)
              </Text>
              <TextInput
                value={draftAppName}
                onChangeText={setDraftAppName}
                placeholder="VD: Hệ thống Quản lý Sinh viên Khoa CNTT"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  marginBottom: 10,
                }}
              />

              <View style={{ flexDirection: "row", marginBottom: 10 }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                    Tên viết tắt
                  </Text>
                  <TextInput
                    value={draftShortName}
                    onChangeText={setDraftShortName}
                    placeholder="QLSV-CNTT"
                    style={{
                      borderWidth: 1,
                      borderColor: "#cbd5e1",
                      borderRadius: 12,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 14,
                    }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                    Phiên bản
                  </Text>
                  <TextInput
                    value={draftVersion}
                    onChangeText={setDraftVersion}
                    placeholder="1.0.0"
                    style={{
                      borderWidth: 1,
                      borderColor: "#cbd5e1",
                      borderRadius: 12,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 14,
                    }}
                  />
                </View>
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Tên Trường (Tiếng Việt)
              </Text>
              <TextInput
                value={draftSchoolName}
                onChangeText={setDraftSchoolName}
                placeholder="VD: Trường Đại học Công Nghệ"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  marginBottom: 10,
                }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Tên Khoa / Tiêu đề chính (Tiếng Việt)
              </Text>
              <TextInput
                value={draftFacultyName}
                onChangeText={setDraftFacultyName}
                placeholder="VD: KHOA CÔNG NGHỆ THÔNG TIN"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  marginBottom: 10,
                }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Mô tả phụ / Khẩu hiệu
              </Text>
              <TextInput
                value={draftSubtitle}
                onChangeText={setDraftSubtitle}
                placeholder="VD: Hệ thống Quản lý & Học vụ Tích hợp"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  marginBottom: 10,
                }}
              />

              <View style={{ flexDirection: "row", marginBottom: 10 }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                    Hotline hỗ trợ
                  </Text>
                  <TextInput
                    value={draftSupportPhone}
                    onChangeText={setDraftSupportPhone}
                    placeholder="028 3800 1234"
                    style={{
                      borderWidth: 1,
                      borderColor: "#cbd5e1",
                      borderRadius: 12,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 13,
                    }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                    Email hỗ trợ IT
                  </Text>
                  <TextInput
                    value={draftSupportEmail}
                    onChangeText={setDraftSupportEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="hotro@university.edu.vn"
                    style={{
                      borderWidth: 1,
                      borderColor: "#cbd5e1",
                      borderRadius: 12,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 13,
                    }}
                  />
                </View>
              </View>

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Địa chỉ Trường / Khoa
              </Text>
              <TextInput
                value={draftAddress}
                onChangeText={setDraftAddress}
                placeholder="VD: Khu đô thị Đại học, TP. Hồ Chí Minh"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  marginBottom: 10,
                }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Website & Bản quyền
              </Text>
              <TextInput
                value={draftWebsite}
                onChangeText={setDraftWebsite}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="https://fit.university.edu.vn"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 13,
                  marginBottom: 8,
                }}
              />
              <TextInput
                value={draftCopyright}
                onChangeText={setDraftCopyright}
                placeholder="© 2026 Khoa Công nghệ Thông tin"
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 13,
                  marginBottom: 10,
                }}
              />

              <Text style={{ fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 6 }}>
                Link ảnh Logo ngoài (tùy chọn)
              </Text>
              {draftLogoUrl?.startsWith("data:image/") && !draftExternalLogoUrl && (
                <View
                  style={{
                    backgroundColor: "#ecfdf5",
                    borderWidth: 1,
                    borderColor: "#a7f3d0",
                    borderRadius: 10,
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    marginBottom: 8,
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <Ionicons name="checkmark-circle" size={14} color="#059669" />
                  <Text style={{ fontSize: 11, fontWeight: "700", color: "#047857", marginLeft: 5, flex: 1 }}>
                    Đang dùng ảnh mã Base64 lưu trực tiếp trong MySQL (app_info)
                  </Text>
                </View>
              )}
              <TextInput
                value={draftExternalLogoUrl}
                onChangeText={setDraftExternalLogoUrl}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Để trống để giữ ảnh Base64 hiện tại hoặc dán https://..."
                style={{
                  borderWidth: 1,
                  borderColor: "#cbd5e1",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 13,
                  marginBottom: 16,
                }}
              />

              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity
                  onPress={() => setEditBrandingModalVisible(false)}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: "#f1f5f9",
                    alignItems: "center",
                    marginRight: 8,
                  }}
                >
                  <Text style={{ fontWeight: "700", color: "#475569" }}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={savingBranding}
                  onPress={handleSaveBranding}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: savingBranding ? "#a78bfa" : "#7c3aed",
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontWeight: "700", color: "#ffffff" }}>
                    {savingBranding ? "Đang lưu..." : "Lưu cấu hình"}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}
