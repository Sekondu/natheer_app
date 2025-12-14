import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  Settings as SettingsIcon,
  Bell,
  Mail,
  MessageSquare,
  Thermometer,
  Gauge,
  Users,
  Shield,
  Info,
  ChevronRight,
} from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export default function Settings() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  // Mock user ID
  const userId = 1;

  // Fetch notification settings
  const { data: settingsData, isLoading } = useQuery({
    queryKey: ["notification-settings", userId],
    queryFn: async () => {
      const response = await fetch(
        `/api/notification-settings?userId=${userId}`,
      );
      if (!response.ok) throw new Error("Failed to fetch settings");
      return response.json();
    },
  });

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (newSettings) => {
      const response = await fetch("/api/notification-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...newSettings }),
      });
      if (!response.ok) throw new Error("Failed to update settings");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notification-settings"] });
    },
    onError: () => {
      Alert.alert("Error", "Failed to update settings. Please try again.");
    },
  });

  const settings = settingsData?.settings || {
    sms_enabled: true,
    email_enabled: true,
    push_enabled: true,
    temperature_threshold: 60,
    low_gas_threshold: 20,
  };

  const handleToggleSetting = (key, value) => {
    updateSettingsMutation.mutate({ [key]: value });
  };

  const handleThresholdChange = (key, value) => {
    updateSettingsMutation.mutate({ [key]: value });
  };

  const settingSections = [
    {
      title: "Notifications",
      icon: Bell,
      items: [
        {
          key: "push_enabled",
          title: "Push Notifications",
          subtitle: "Receive alerts on your device",
          type: "toggle",
          value: settings.push_enabled,
        },
        {
          key: "sms_enabled",
          title: "SMS Alerts",
          subtitle: "Emergency alerts via text message",
          type: "toggle",
          value: settings.sms_enabled,
        },
        {
          key: "email_enabled",
          title: "Email Notifications",
          subtitle: "Daily reports and alerts via email",
          type: "toggle",
          value: settings.email_enabled,
        },
      ],
    },
    {
      title: "Alert Thresholds",
      icon: Shield,
      items: [
        {
          key: "temperature_threshold",
          title: "Temperature Alert",
          subtitle: `Alert when temperature exceeds ${settings.temperature_threshold}°C`,
          type: "threshold",
          value: settings.temperature_threshold,
          unit: "°C",
          min: 40,
          max: 80,
          step: 5,
        },
        {
          key: "low_gas_threshold",
          title: "Low Gas Alert",
          subtitle: `Alert when gas level drops below ${settings.low_gas_threshold}%`,
          type: "threshold",
          value: settings.low_gas_threshold,
          unit: "%",
          min: 5,
          max: 50,
          step: 5,
        },
      ],
    },
    {
      title: "Account",
      icon: Users,
      items: [
        {
          key: "emergency_contacts",
          title: "Emergency Contacts",
          subtitle: "Manage who gets notified in emergencies",
          type: "navigation",
        },
        {
          key: "profile",
          title: "Profile Settings",
          subtitle: "Update your personal information",
          type: "navigation",
        },
      ],
    },
    {
      title: "About",
      icon: Info,
      items: [
        {
          key: "version",
          title: "App Version",
          subtitle: "1.0.0",
          type: "info",
        },
        {
          key: "support",
          title: "Support",
          subtitle: "Get help and contact support",
          type: "navigation",
        },
      ],
    },
  ];

  const ThresholdSelector = ({ item }) => {
    const values = [];
    for (let i = item.min; i <= item.max; i += item.step) {
      values.push(i);
    }

    return (
      <View style={{ marginTop: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 4 }}>
            {values.map((value) => (
              <TouchableOpacity
                key={value}
                style={{
                  backgroundColor: item.value === value ? "#2563EB" : "#F3F4F6",
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 20,
                  minWidth: 60,
                  alignItems: "center",
                }}
                onPress={() => handleThresholdChange(item.key, value)}
              >
                <Text
                  style={{
                    color: item.value === value ? "white" : "#374151",
                    fontWeight: "600",
                    fontSize: 14,
                  }}
                >
                  {value}
                  {item.unit}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient
          colors={["#6366F1", "#4F46E5"]}
          style={{
            paddingTop: insets.top + 20,
            paddingHorizontal: 20,
            paddingBottom: 30,
            borderBottomLeftRadius: 24,
            borderBottomRightRadius: 24,
          }}
        >
          <Text
            style={{
              fontSize: 28,
              fontWeight: "bold",
              color: "white",
              marginBottom: 8,
            }}
          >
            Settings
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: "#C7D2FE",
              opacity: 0.9,
            }}
          >
            Customize your experience
          </Text>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          {settingSections.map((section, sectionIndex) => {
            const IconComponent = section.icon;

            return (
              <View
                key={section.title}
                style={{
                  backgroundColor: "white",
                  borderRadius: 16,
                  padding: 20,
                  marginBottom: 16,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 8,
                  elevation: 3,
                }}
              >
                {/* Section Header */}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginBottom: 16,
                  }}
                >
                  <View
                    style={{
                      backgroundColor: "#EBF8FF",
                      padding: 8,
                      borderRadius: 8,
                      marginRight: 12,
                    }}
                  >
                    <IconComponent size={20} color="#2563EB" />
                  </View>
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: "bold",
                      color: "#1F2937",
                    }}
                  >
                    {section.title}
                  </Text>
                </View>

                {/* Section Items */}
                {section.items.map((item, itemIndex) => (
                  <View key={item.key}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingVertical: 12,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontSize: 16,
                            fontWeight: "600",
                            color: "#1F2937",
                            marginBottom: 2,
                          }}
                        >
                          {item.title}
                        </Text>
                        <Text
                          style={{
                            fontSize: 14,
                            color: "#6B7280",
                          }}
                        >
                          {item.subtitle}
                        </Text>
                      </View>

                      {/* Control based on type */}
                      {item.type === "toggle" && (
                        <Switch
                          value={item.value}
                          onValueChange={(value) =>
                            handleToggleSetting(item.key, value)
                          }
                          trackColor={{ false: "#E5E7EB", true: "#93C5FD" }}
                          thumbColor={item.value ? "#2563EB" : "#F3F4F6"}
                        />
                      )}

                      {item.type === "navigation" && (
                        <TouchableOpacity
                          style={{
                            padding: 8,
                          }}
                          onPress={() => {
                            Alert.alert(
                              "Coming Soon",
                              "This feature will be available in a future update.",
                            );
                          }}
                        >
                          <ChevronRight size={20} color="#6B7280" />
                        </TouchableOpacity>
                      )}

                      {item.type === "info" && (
                        <Text
                          style={{
                            fontSize: 14,
                            color: "#6B7280",
                            fontWeight: "500",
                          }}
                        >
                          {item.subtitle}
                        </Text>
                      )}
                    </View>

                    {/* Threshold Selector */}
                    {item.type === "threshold" && (
                      <ThresholdSelector item={item} />
                    )}

                    {/* Divider */}
                    {itemIndex < section.items.length - 1 && (
                      <View
                        style={{
                          height: 1,
                          backgroundColor: "#F3F4F6",
                          marginVertical: 8,
                        }}
                      />
                    )}
                  </View>
                ))}
              </View>
            );
          })}

          {/* Emergency Info Card */}
          <View
            style={{
              backgroundColor: "#FEF2F2",
              borderRadius: 12,
              padding: 16,
              borderLeftWidth: 4,
              borderLeftColor: "#DC2626",
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                color: "#DC2626",
                marginBottom: 8,
              }}
            >
              Emergency Information
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: "#DC2626",
                lineHeight: 20,
              }}
            >
              In case of gas leaks or emergencies, immediately:{"\n"}• Turn off
              the gas valve{"\n"}• Evacuate the area{"\n"}• Call emergency
              services: 911{"\n"}• Do not use electrical devices or open flames
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
