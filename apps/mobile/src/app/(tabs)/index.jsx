import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  Thermometer,
  Gauge,
  Battery,
  Calendar,
  Power,
  PowerOff,
  AlertTriangle,
  CheckCircle,
  Clock,
} from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";

const { width: screenWidth } = Dimensions.get("window");

export default function Dashboard() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  // Mock user ID - in real app, get from auth
  const userId = 1;

  // Fetch cylinders data
  const {
    data: cylindersData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["cylinders", userId],
    queryFn: async () => {
      const response = await fetch(`/api/cylinders?userId=${userId}`);
      if (!response.ok) {
        throw new Error("Failed to fetch cylinders");
      }
      return response.json();
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Valve control mutation
  const valveControlMutation = useMutation({
    mutationFn: async ({ cylinderId, commandType }) => {
      const response = await fetch("/api/device-commands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cylinderId, commandType }),
      });
      if (!response.ok) {
        throw new Error("Failed to control valve");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cylinders"] });
    },
    onError: (error) => {
      Alert.alert("Error", "Failed to control valve. Please try again.");
    },
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleValveToggle = (cylinder) => {
    const isOpen = cylinder.valve_status === "OPEN";
    const commandType = isOpen ? "VALVE_CLOSE" : "VALVE_OPEN";
    const action = isOpen ? "close" : "open";

    Alert.alert(
      "Valve Control",
      `Are you sure you want to ${action} the valve for ${cylinder.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: action.charAt(0).toUpperCase() + action.slice(1),
          onPress: () =>
            valveControlMutation.mutate({
              cylinderId: cylinder.id,
              commandType,
            }),
        },
      ],
    );
  };

  const getStatusColor = (gasLevel) => {
    const level = Number(gasLevel) || 0;
    if (level > 50) return "#10B981"; // Green
    if (level > 20) return "#F59E0B"; // Yellow
    return "#EF4444"; // Red
  };

  const getStatusText = (gasLevel) => {
    const level = Number(gasLevel) || 0;
    if (level > 50) return "Good";
    if (level > 20) return "Low";
    return "Critical";
  };

  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return "No data";
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now - time) / (1000 * 60));

    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const cylinders = cylindersData?.cylinders || [];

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
          colors={["#2563EB", "#1D4ED8"]}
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
            NATHEER
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: "#BFDBFE",
              opacity: 0.9,
            }}
          >
            Gas Cylinder Monitoring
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
                {cylinders.length}
              </Text>
              <Text style={{ color: "#BFDBFE", fontSize: 12 }}>
                Total Cylinders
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
                {cylinders.filter((c) => c.valve_status === "OPEN").length}
              </Text>
              <Text style={{ color: "#BFDBFE", fontSize: 12 }}>Active</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Cylinders List */}
        <View style={{ padding: 20 }}>
          <Text
            style={{
              fontSize: 20,
              fontWeight: "bold",
              color: "#1F2937",
              marginBottom: 16,
            }}
          >
            Your Cylinders
          </Text>

          {isLoading ? (
            <View
              style={{
                backgroundColor: "white",
                padding: 40,
                borderRadius: 16,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#6B7280" }}>Loading cylinders...</Text>
            </View>
          ) : cylinders.length === 0 ? (
            <View
              style={{
                backgroundColor: "white",
                padding: 40,
                borderRadius: 16,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#6B7280", textAlign: "center" }}>
                No cylinders found. Add your first cylinder to get started.
              </Text>
              <TouchableOpacity
                style={{
                  backgroundColor: "#2563EB",
                  paddingHorizontal: 24,
                  paddingVertical: 12,
                  borderRadius: 8,
                  marginTop: 16,
                }}
                onPress={() => router.push("/(tabs)/add-cylinder")}
              >
                <Text style={{ color: "white", fontWeight: "600" }}>
                  Add Cylinder
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            cylinders.map((cylinder) => (
              <TouchableOpacity
                key={cylinder.id}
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
                onPress={() => router.push(`/(tabs)/cylinder/${cylinder.id}`)}
              >
                {/* Cylinder Header */}
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 16,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 18,
                        fontWeight: "bold",
                        color: "#1F2937",
                        marginBottom: 4,
                      }}
                    >
                      {cylinder.name}
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        color: "#6B7280",
                      }}
                    >
                      {cylinder.location || "No location set"}
                    </Text>
                  </View>

                  {/* Valve Control */}
                  <TouchableOpacity
                    style={{
                      backgroundColor:
                        cylinder.valve_status === "OPEN"
                          ? "#10B981"
                          : "#6B7280",
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 20,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                    }}
                    onPress={() => handleValveToggle(cylinder)}
                    disabled={valveControlMutation.isLoading}
                  >
                    {cylinder.valve_status === "OPEN" ? (
                      <Power size={16} color="white" />
                    ) : (
                      <PowerOff size={16} color="white" />
                    )}
                    <Text
                      style={{
                        color: "white",
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      {cylinder.valve_status === "OPEN" ? "ON" : "OFF"}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Gas Level */}
                <View
                  style={{
                    backgroundColor: "#F8FAFC",
                    padding: 16,
                    borderRadius: 12,
                    marginBottom: 16,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: "#374151",
                      }}
                    >
                      Gas Level
                    </Text>
                    <Text
                      style={{
                        fontSize: 18,
                        fontWeight: "bold",
                        color: getStatusColor(
                          cylinder.gas_level_percentage || 0,
                        ),
                      }}
                    >
                      {Number(cylinder.gas_level_percentage || 0).toFixed(1)}%
                    </Text>
                  </View>

                  {/* Progress Bar */}
                  <View
                    style={{
                      height: 8,
                      backgroundColor: "#E5E7EB",
                      borderRadius: 4,
                      overflow: "hidden",
                    }}
                  >
                    <View
                      style={{
                        height: "100%",
                        width: `${Number(cylinder.gas_level_percentage || 0)}%`,
                        backgroundColor: getStatusColor(
                          cylinder.gas_level_percentage || 0,
                        ),
                      }}
                    />
                  </View>

                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: 8,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        color: "#6B7280",
                      }}
                    >
                      Status:{" "}
                      {getStatusText(cylinder.gas_level_percentage || 0)}
                    </Text>
                    {cylinder.predicted_days_remaining && (
                      <Text
                        style={{
                          fontSize: 12,
                          color: "#6B7280",
                        }}
                      >
                        ~{cylinder.predicted_days_remaining} days left
                      </Text>
                    )}
                  </View>
                </View>

                {/* Sensor Data */}
                <View
                  style={{
                    flexDirection: "row",
                    gap: 12,
                  }}
                >
                  <View
                    style={{
                      flex: 1,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <Thermometer size={16} color="#EF4444" />
                    <View>
                      <Text
                        style={{
                          fontSize: 12,
                          color: "#6B7280",
                        }}
                      >
                        Temperature
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "600",
                          color: "#1F2937",
                        }}
                      >
                        {Number(cylinder.temperature || 0).toFixed(1) || "--"}°C
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{
                      flex: 1,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <Battery size={16} color="#10B981" />
                    <View>
                      <Text
                        style={{
                          fontSize: 12,
                          color: "#6B7280",
                        }}
                      >
                        Battery
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "600",
                          color: "#1F2937",
                        }}
                      >
                        {cylinder.battery_level || "--"}%
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{
                      flex: 1,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <Clock size={16} color="#6B7280" />
                    <View>
                      <Text
                        style={{
                          fontSize: 12,
                          color: "#6B7280",
                        }}
                      >
                        Updated
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "600",
                          color: "#1F2937",
                        }}
                      >
                        {formatTimeAgo(cylinder.last_reading)}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}
