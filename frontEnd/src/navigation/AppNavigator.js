import React from "react";
import { Platform } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

// Context xác thực
import { useAuth } from "../context/AuthContext";

// Screens
import LoginScreen from "../screens/LoginScreen";
import StudentListScreen from "../screens/StudentListScreen";
import StudentDetailScreen from "../screens/StudentDetailScreen";
import StudentFormScreen from "../screens/StudentFormScreen";
import FacultyHubScreen from "../screens/FacultyHubScreen";
import ClassManagementScreen from "../screens/ClassManagementScreen";
import LecturerListScreen from "../screens/LecturerListScreen";
import RoleManagementScreen from "../screens/RoleManagementScreen";
import ProfileScreen from "../screens/ProfileScreen";
import NotificationsScreen from "../screens/NotificationsScreen";
import AttendanceScreen from "../screens/AttendanceScreen";
import ExamScheduleScreen from "../screens/ExamScheduleScreen";
import WarningScreen from "../screens/WarningScreen";
import AnalyticsDashboardScreen from "../screens/AnalyticsDashboardScreen";
import StudentHomeScreen from "../screens/StudentHomeScreen";
import StudentIdCardScreen from "../screens/StudentIdCardScreen";
import ScheduleScreen from "../screens/ScheduleScreen";
import ThesisScreen from "../screens/ThesisScreen";
import InternshipScreen from "../screens/InternshipScreen";
import RequestsScreen from "../screens/RequestsScreen";
import EventsScreen from "../screens/EventsScreen";
import FinanceScreen from "../screens/FinanceScreen";
import ResearchScreen from "../screens/ResearchScreen";
import MasterDataScreen from "../screens/MasterDataScreen";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// 1. Stack Quản lý Sinh viên (Admin & Giảng viên)
function AdminStudentStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: "#ffffff" },
        headerTitleStyle: { fontWeight: "700", color: "#1e293b" },
        headerTintColor: "#2563eb",
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="StudentList" component={StudentListScreen} options={{ headerShown: false }} />
      <Stack.Screen name="StudentDetail" component={StudentDetailScreen} options={{ title: "Hồ Sơ Sinh Viên" }} />
      <Stack.Screen
        name="StudentForm"
        component={StudentFormScreen}
        options={({ route }) => ({
          title: route.params?.mode === "edit" ? "Sửa Hồ Sơ" : "Thêm Sinh Viên",
        })}
      />
    </Stack.Navigator>
  );
}

// 2. Stack Portal cá nhân (Sinh viên)
function StudentPortalStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: "#ffffff" },
        headerTitleStyle: { fontWeight: "700", color: "#1e293b" },
        headerTintColor: "#2563eb",
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="StudentHome" component={StudentHomeScreen} options={{ headerShown: false }} />
      <Stack.Screen name="StudentDetail" component={StudentDetailScreen} options={{ title: "Học Vụ & Bảng Điểm" }} />
      <Stack.Screen name="StudentIdCard" component={StudentIdCardScreen} options={{ title: "Thẻ Sinh Viên Điện Tử" }} />
      <Stack.Screen name="StudentRequests" component={RequestsScreen} options={{ title: "Đơn Từ Học Vụ Của Tôi" }} />
      <Stack.Screen name="NotificationsScreen" component={NotificationsScreen} options={{ title: "Hộp Thư Thông Báo" }} />
      <Stack.Screen name="AttendanceScreen" component={AttendanceScreen} options={{ title: "Chuyên Cần & Điểm Danh" }} />
      <Stack.Screen name="ExamScheduleScreen" component={ExamScheduleScreen} options={{ title: "Lịch Thi Học Kỳ" }} />
      <Stack.Screen name="FinanceScreen" component={FinanceScreen} options={{ title: "Học Phí & Học Bổng Của Tôi" }} />
      <Stack.Screen name="ThesesScreen" component={ThesisScreen} options={{ title: "Khóa Luận Tốt Nghiệp" }} />
      <Stack.Screen name="InternshipScreen" component={InternshipScreen} options={{ title: "Thực Tập Doanh Nghiệp (OJT)" }} />
      <Stack.Screen name="ResearchScreen" component={ResearchScreen} options={{ title: "Nghiên Cứu Khoa Học (NCKH)" }} />
      <Stack.Screen name="WarningScreen" component={WarningScreen} options={{ title: "Cảnh Báo Học Vụ" }} />
      <Stack.Screen name="LecturerListScreen" component={LecturerListScreen} options={{ title: "Danh Sách Giảng Viên Khoa" }} />
    </Stack.Navigator>
  );
}

// 3. Stack Hub Nghiệp vụ Khoa
function HubStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: "#ffffff" },
        headerTitleStyle: { fontWeight: "700", color: "#1e293b" },
        headerTintColor: "#2563eb",
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="FacultyHub" component={FacultyHubScreen} options={{ headerShown: false }} />
      <Stack.Screen name="RoleManagementScreen" component={RoleManagementScreen} options={{ title: "Quản Trị IT & Phân Quyền" }} />
      <Stack.Screen name="MasterDataScreen" component={MasterDataScreen} options={{ title: "Danh Mục Ngành, Môn & Học Kỳ" }} />
      <Stack.Screen name="ClassManagementScreen" component={ClassManagementScreen} options={{ title: "Lớp Sinh Hoạt & CVHT" }} />
      <Stack.Screen name="LecturerListScreen" component={LecturerListScreen} options={{ title: "Danh Sách Giảng Viên Khoa" }} />
      <Stack.Screen name="AnalyticsDashboardScreen" component={AnalyticsDashboardScreen} options={{ title: "Trung Tâm Báo Cáo & Phân Tích" }} />
      <Stack.Screen name="ScheduleScreen" component={ScheduleScreen} options={{ title: "Lịch Học & Lịch Giảng Dạy" }} />
      <Stack.Screen name="AttendanceScreen" component={AttendanceScreen} options={{ title: "Điểm Danh Buổi Học" }} />
      <Stack.Screen name="ExamScheduleScreen" component={ExamScheduleScreen} options={{ title: "Lịch Thi Học Kỳ" }} />
      <Stack.Screen name="NotificationsScreen" component={NotificationsScreen} options={{ title: "Hộp Thư Thông Báo" }} />
      <Stack.Screen name="ThesesScreen" component={ThesisScreen} options={{ title: "Khóa Luận Tốt Nghiệp" }} />
      <Stack.Screen name="InternshipScreen" component={InternshipScreen} options={{ title: "Thực Tập Doanh Nghiệp" }} />
      <Stack.Screen name="RequestsScreen" component={RequestsScreen} options={{ title: "Duyệt Đơn Từ Học Vụ" }} />
      <Stack.Screen name="WarningScreen" component={WarningScreen} options={{ title: "Cảnh Báo Học Vụ" }} />
      <Stack.Screen name="FinanceScreen" component={FinanceScreen} options={{ title: "Học Phí & Học Bổng" }} />
      <Stack.Screen name="ResearchScreen" component={ResearchScreen} options={{ title: "Nghiên Cứu Khoa Học" }} />
      <Stack.Screen name="EventsScreen" component={EventsScreen} options={{ title: "Sự Kiện & Điểm Rèn Luyện" }} />
    </Stack.Navigator>
  );
}

// Hook tính toán thanh điều hướng dưới tự động tránh thanh Home Indicator (iOS) & thanh điều hướng hệ thống (Android)
function useResponsiveTabBarStyle() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, Platform.OS === "android" ? 12 : 10);
  return {
    backgroundColor: "#ffffff",
    borderTopColor: "#e2e8f0",
    borderTopWidth: 1,
    height: 58 + bottomPadding,
    paddingBottom: bottomPadding,
    paddingTop: 8,
  };
}

// 4. Tab Sinh viên
function StudentTabNavigator() {
  const tabBarStyle = useResponsiveTabBarStyle();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          const icons = {
            StudentTab: "home",
            ScheduleTab: "time",
            CardTab: "barcode",
            EventsTab: "calendar",
            ProfileTab: "person-circle",
          };
          return <Ionicons name={icons[route.name] || "ellipse"} size={size} color={color} />;
        },
        tabBarActiveTintColor: "#2563eb",
        tabBarInactiveTintColor: "#94a3b8",
        tabBarHideOnKeyboard: Platform.OS === "android",
        tabBarStyle,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600", marginBottom: 2 },
      })}
    >
      <Tab.Screen
        name="StudentTab"
        component={StudentPortalStack}
        options={{ title: "Trang Chủ", headerShown: false }}
      />
      <Tab.Screen
        name="ScheduleTab"
        component={ScheduleScreen}
        options={{
          title: "Lịch Học",
          headerShown: true,
          headerTitle: "Thời Khóa Biểu Tuần",
          headerStyle: { backgroundColor: "#ffffff" },
          headerTitleStyle: { fontWeight: "700", color: "#1e293b" },
        }}
      />
      <Tab.Screen
        name="CardTab"
        component={StudentIdCardScreen}
        options={{
          title: "Thẻ Sinh Viên",
          headerShown: true,
          headerTitle: "Thẻ Sinh Viên Điện Tử",
          headerStyle: { backgroundColor: "#ffffff" },
          headerTitleStyle: { fontWeight: "700", color: "#1e293b" },
        }}
      />
      <Tab.Screen
        name="EventsTab"
        component={EventsScreen}
        options={{
          title: "Sự Kiện",
          headerShown: true,
          headerTitle: "Sự Kiện & Điểm Rèn Luyện",
          headerStyle: { backgroundColor: "#ffffff" },
          headerTitleStyle: { fontWeight: "700", color: "#1e293b" },
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: "Thông Tin", headerShown: false }}
      />
    </Tab.Navigator>
  );
}

// 5. Tab Admin / Giảng viên
function AdminTabNavigator() {
  const tabBarStyle = useResponsiveTabBarStyle();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          const icons = {
            StudentsTab: "people",
            HubTab: "grid",
            WarningsTab: "alert-circle",
            ProfileTab: "person-circle",
          };
          return <Ionicons name={icons[route.name] || "ellipse"} size={size} color={color} />;
        },
        tabBarActiveTintColor: "#2563eb",
        tabBarInactiveTintColor: "#94a3b8",
        headerShown: false,
        tabBarHideOnKeyboard: Platform.OS === "android",
        tabBarStyle,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600", marginBottom: 2 },
      })}
    >
      <Tab.Screen name="StudentsTab" component={AdminStudentStack} options={{ title: "Sinh Viên" }} />
      <Tab.Screen name="HubTab" component={HubStack} options={{ title: "Nghiệp Vụ Khoa" }} />
      <Tab.Screen
        name="WarningsTab"
        component={WarningScreen}
        options={{
          title: "Cảnh Báo",
          headerShown: true,
          headerTitle: "Học Vụ & Cảnh Báo",
          headerStyle: { backgroundColor: "#ffffff" },
          headerTitleStyle: { fontWeight: "700", color: "#1e293b" },
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: "Thông Tin", headerShown: false }}
      />
    </Tab.Navigator>
  );
}

// 6. Navigation Gốc DUY NHẤT
export default function AppNavigator() {
  const { user } = useAuth();

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: "none" }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : user.role === "student" ? (
          <Stack.Screen name="StudentMain" component={StudentTabNavigator} />
        ) : (
          <Stack.Screen name="AdminMain" component={AdminTabNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
