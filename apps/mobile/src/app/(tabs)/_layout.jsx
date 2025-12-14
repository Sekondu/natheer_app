import { Tabs } from "expo-router";
import { Home, BarChart3, Bell, Settings, Plus } from "lucide-react-native";
import { StatusBar } from "expo-status-bar";

export default function TabLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: "#ffffff",
            borderTopWidth: 1,
            borderTopColor: "#E5E7EB",
            paddingTop: 8,
            paddingBottom: 8,
            height: 88,
          },
          tabBarActiveTintColor: "#2563EB",
          tabBarInactiveTintColor: "#6B7280",
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: "500",
            marginTop: 4,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Dashboard",
            tabBarIcon: ({ color, size }) => <Home color={color} size={24} />,
          }}
        />
        <Tabs.Screen
          name="analytics"
          options={{
            title: "Analytics",
            tabBarIcon: ({ color, size }) => (
              <BarChart3 color={color} size={24} />
            ),
          }}
        />
        <Tabs.Screen
          name="add-cylinder"
          options={{
            title: "Add",
            tabBarIcon: ({ color, size }) => <Plus color={color} size={24} />,
          }}
        />
        <Tabs.Screen
          name="alerts"
          options={{
            title: "Alerts",
            tabBarIcon: ({ color, size }) => <Bell color={color} size={24} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: "Settings",
            tabBarIcon: ({ color, size }) => (
              <Settings color={color} size={24} />
            ),
          }}
        />
        <Tabs.Screen
          name="cylinder/[id]"
          options={{
            href: null, // Hide from tab bar
          }}
        />
      </Tabs>
    </>
  );
}
