import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Thermometer,
  Gauge,
  Battery,
  Shield,
  X,
} from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export default function Alerts() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("all"); // all, unresolved, resolved

  // Mock user ID
  const userId = 1;

  // Fetch alerts
  const {
    data: alertsData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["alerts", userId, filter],
    queryFn: async () => {
      let url = `/api/alerts?userId=${userId}`;
      if (filter === "unresolved") {
        url += "&isResolved=false";
      } else if (filter === "resolved") {
        url += "&isResolved=true";
      }

      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch alerts");
      return response.json();
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Resolve alert mutation
  const resolveAlertMutation = useMutation({
    mutationFn: async (alertId) => {
      const response = await fetch(`/api/alerts/${alertId}/resolve`, {
        method: "PUT",
      });
      if (!response.ok) throw new Error("Failed to resolve alert");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
    onError: () => {
      Alert.alert("Error", "Failed to resolve alert. Please try again.");
    },
  });

  const alerts = alertsData?.alerts || [];

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleResolveAlert = (alert) => {
    Alert.alert("Resolve Alert", `Mark "${alert.message}" as resolved?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Resolve",
        onPress: () => resolveAlertMutation.mutate(alert.id),
      },
    ]);
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case "critical":
        return "#DC2626";
      case "high":
        return "#EA580C";
      case "medium":
        return "#D97706";
      case "low":
        return "#65A30D";
      default:
        return "#6B7280";
    }
  };

  const getSeverityIcon = (alertType) => {
    switch (alertType) {
      case "TEMPERATURE_HIGH":
        return Thermometer;
      case "GAS_LOW":
        return Gauge;
      case "BATTERY_LOW":
        return Battery;
      case "GAS_LEAK":
        return AlertTriangle;
      default:
        return Shield;
    }
  };

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now - time) / (1000 * 60));

    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const filters = [
    { key: "all", label: "All" },
    { key: "unresolved", label: "Active" },
    { key: "resolved", label: "Resolved" },
  ];

  const unresolvedCount = alerts.filter((alert) => !alert.is_resolved).length;
  const criticalCount = alerts.filter(
    (alert) => alert.severity === "CRITICAL" && !alert.is_resolved,
  ).length;

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient
          colors={["#DC2626", "#B91C1C"]}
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
            Alerts
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: "#FCA5A5",
              opacity: 0.9,
            }}
          >
            Safety notifications and warnings
          </Text>

          {/* Quick Stats */}
          <View
            style={{
              flexDirection: "row",
              marginTop: 20,
              gap: 16,
            }}
          >
            <View
              style={{
                flex: 1,
                backgroundColor: "rgba(255, 255, 255, 0.1)",
                padding: 16,
                borderRadius: 12,
                alignItems: "center",
              }}
            >
              <Text
                style={{ color: "white", fontSize: 24, fontWeight: "bold" }}
              >
                {unresolvedCount}
              </Text>
              <Text style={{ color: "#FCA5A5", fontSize: 12 }}>
                Active Alerts
              </Text>
            </View>
            <View
              style={{
                flex: 1,
                backgroundColor: "rgba(255, 255, 255, 0.1)",
                padding: 16,
                borderRadius: 12,
                alignItems: "center",
              }}
            >
              <Text
                style={{ color: "white", fontSize: 24, fontWeight: "bold" }}
              >
                {criticalCount}
              </Text>
              <Text style={{ color: "#FCA5A5", fontSize: 12 }}>Critical</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          {/* Filter Tabs */}
          <View
            style={{
              flexDirection: "row",
              backgroundColor: "white",
              borderRadius: 12,
              padding: 4,
              marginBottom: 20,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 2,
            }}
          >
            {filters.map((filterOption) => (
              <TouchableOpacity
                key={filterOption.key}
                style={{
                  flex: 1,
                  backgroundColor:
                    filter === filterOption.key ? "#DC2626" : "transparent",
                  paddingVertical: 12,
                  borderRadius: 8,
                  alignItems: "center",
                }}
                onPress={() => setFilter(filterOption.key)}
              >
                <Text
                  style={{
                    color: filter === filterOption.key ? "white" : "#6B7280",
                    fontWeight: "600",
                  }}
                >
                  {filterOption.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Alerts List */}
          {isLoading ? (
            <View
              style={{
                backgroundColor: "white",
                padding: 40,
                borderRadius: 16,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#6B7280" }}>Loading alerts...</Text>
            </View>
          ) : alerts.length === 0 ? (
            <View
              style={{
                backgroundColor: "white",
                padding: 40,
                borderRadius: 16,
                alignItems: "center",
              }}
            >
              <CheckCircle size={48} color="#10B981" />
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "600",
                  color: "#1F2937",
                  marginTop: 16,
                  textAlign: "center",
                }}
              >
                {filter === "unresolved"
                  ? "No Active Alerts"
                  : filter === "resolved"
                    ? "No Resolved Alerts"
                    : "No Alerts"}
              </Text>
              <Text
                style={{
                  color: "#6B7280",
                  textAlign: "center",
                  marginTop: 8,
                }}
              >
                {filter === "unresolved"
                  ? "All your cylinders are operating normally"
                  : "No alerts found for the selected filter"}
              </Text>
            </View>
          ) : (
            alerts.map((alert) => {
              const IconComponent = getSeverityIcon(alert.alert_type);
              const severityColor = getSeverityColor(alert.severity);

              return (
                <View
                  key={alert.id}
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
                    borderLeftWidth: 4,
                    borderLeftColor: severityColor,
                  }}
                >
                  {/* Alert Header */}
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: 12,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        flex: 1,
                      }}
                    >
                      <View
                        style={{
                          backgroundColor: `${severityColor}20`,
                          padding: 8,
                          borderRadius: 8,
                          marginRight: 12,
                        }}
                      >
                        <IconComponent size={20} color={severityColor} />
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontSize: 16,
                            fontWeight: "bold",
                            color: "#1F2937",
                            marginBottom: 2,
                          }}
                        >
                          {alert.cylinder_name}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12,
                            color: "#6B7280",
                          }}
                        >
                          {alert.cylinder_location || "No location"}
                        </Text>
                      </View>
                    </View>

                    {/* Severity Badge */}
                    <View
                      style={{
                        backgroundColor: severityColor,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 12,
                      }}
                    >
                      <Text
                        style={{
                          color: "white",
                          fontSize: 10,
                          fontWeight: "600",
                          textTransform: "uppercase",
                        }}
                      >
                        {alert.severity}
                      </Text>
                    </View>
                  </View>

                  {/* Alert Message */}
                  <Text
                    style={{
                      fontSize: 14,
                      color: "#374151",
                      lineHeight: 20,
                      marginBottom: 16,
                    }}
                  >
                    {alert.message}
                  </Text>

                  {/* Alert Footer */}
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                      }}
                    >
                      <Clock size={14} color="#6B7280" />
                      <Text
                        style={{
                          fontSize: 12,
                          color: "#6B7280",
                          marginLeft: 6,
                        }}
                      >
                        {formatTimeAgo(alert.created_at)}
                      </Text>

                      {alert.is_resolved && (
                        <>
                          <Text
                            style={{
                              fontSize: 12,
                              color: "#6B7280",
                              marginHorizontal: 8,
                            }}
                          >
                            •
                          </Text>
                          <CheckCircle size={14} color="#10B981" />
                          <Text
                            style={{
                              fontSize: 12,
                              color: "#10B981",
                              marginLeft: 4,
                            }}
                          >
                            Resolved
                          </Text>
                        </>
                      )}
                    </View>

                    {/* Resolve Button */}
                    {!alert.is_resolved && (
                      <TouchableOpacity
                        style={{
                          backgroundColor: "#10B981",
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 16,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 4,
                        }}
                        onPress={() => handleResolveAlert(alert)}
                        disabled={resolveAlertMutation.isLoading}
                      >
                        <CheckCircle size={14} color="white" />
                        <Text
                          style={{
                            color: "white",
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          Resolve
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}
