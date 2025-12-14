import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { LineGraph } from "react-native-graph";
import {
  ArrowLeft,
  Power,
  PowerOff,
  Thermometer,
  Gauge,
  Battery,
  Calendar,
  MapPin,
  Settings,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Clock,
} from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";

const { width: screenWidth } = Dimensions.get("window");

export default function CylinderDetail() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { id } = useLocalSearchParams();
  const [selectedPeriod, setSelectedPeriod] = useState("7d");

  // Fetch cylinder details
  const { data: cylinderData, isLoading: cylinderLoading } = useQuery({
    queryKey: ["cylinder", id],
    queryFn: async () => {
      const response = await fetch(`/api/cylinders/${id}`);
      if (!response.ok) throw new Error("Failed to fetch cylinder");
      return response.json();
    },
    enabled: !!id,
  });

  // Fetch sensor readings for charts
  const { data: readingsData, isLoading: readingsLoading } = useQuery({
    queryKey: ["sensor-readings", id, selectedPeriod],
    queryFn: async () => {
      const response = await fetch(
        `/api/sensor-readings?cylinderId=${id}&period=${selectedPeriod}&limit=100`,
      );
      if (!response.ok) throw new Error("Failed to fetch readings");
      return response.json();
    },
    enabled: !!id,
  });

  // Valve control mutation
  const valveControlMutation = useMutation({
    mutationFn: async ({ commandType }) => {
      const response = await fetch("/api/device-commands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cylinderId: id, commandType }),
      });
      if (!response.ok) throw new Error("Failed to control valve");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cylinder", id] });
      queryClient.invalidateQueries({ queryKey: ["sensor-readings", id] });
    },
    onError: () => {
      Alert.alert("Error", "Failed to control valve. Please try again.");
    },
  });

  const cylinder = cylinderData?.cylinder;
  const readings = readingsData?.readings || [];

  // Prepare chart data
  const gasLevelData = readings
    .filter((r) => r.gas_level_percentage !== null)
    .map((reading) => ({
      date: new Date(reading.timestamp),
      value: reading.gas_level_percentage,
    }))
    .reverse();

  const temperatureData = readings
    .filter((r) => r.temperature !== null)
    .map((reading) => ({
      date: new Date(reading.timestamp),
      value: reading.temperature,
    }))
    .reverse();

  const handleValveToggle = () => {
    if (!cylinder) return;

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
          onPress: () => valveControlMutation.mutate({ commandType }),
        },
      ],
    );
  };

  const getStatusColor = (gasLevel) => {
    const level = Number(gasLevel) || 0;
    if (level > 50) return "#10B981";
    if (level > 20) return "#F59E0B";
    return "#EF4444";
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

  const periods = [
    { key: "24h", label: "24H" },
    { key: "7d", label: "7D" },
    { key: "30d", label: "30D" },
  ];

  if (cylinderLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#F8FAFC",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text style={{ color: "#6B7280" }}>Loading cylinder details...</Text>
      </View>
    );
  }

  if (!cylinder) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#F8FAFC",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text style={{ color: "#6B7280" }}>Cylinder not found</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient
          colors={["#1F2937", "#111827"]}
          style={{
            paddingTop: insets.top + 20,
            paddingHorizontal: 20,
            paddingBottom: 30,
            borderBottomLeftRadius: 24,
            borderBottomRightRadius: 24,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <TouchableOpacity
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.1)",
                padding: 8,
                borderRadius: 8,
                marginRight: 16,
              }}
              onPress={() => router.back()}
            >
              <ArrowLeft size={24} color="white" />
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: 24,
                  fontWeight: "bold",
                  color: "white",
                  marginBottom: 4,
                }}
              >
                {cylinder.name}
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <MapPin size={16} color="#9CA3AF" />
                <Text
                  style={{
                    fontSize: 14,
                    color: "#9CA3AF",
                    marginLeft: 6,
                  }}
                >
                  {cylinder.location || "No location set"}
                </Text>
              </View>
            </View>

            {/* Valve Control */}
            <TouchableOpacity
              style={{
                backgroundColor:
                  cylinder.valve_status === "OPEN" ? "#10B981" : "#6B7280",
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderRadius: 24,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
              }}
              onPress={handleValveToggle}
              disabled={valveControlMutation.isLoading}
            >
              {cylinder.valve_status === "OPEN" ? (
                <Power size={20} color="white" />
              ) : (
                <PowerOff size={20} color="white" />
              )}
              <Text
                style={{
                  color: "white",
                  fontSize: 14,
                  fontWeight: "600",
                }}
              >
                {cylinder.valve_status === "OPEN" ? "ON" : "OFF"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Status Cards */}
          <View
            style={{
              flexDirection: "row",
              gap: 12,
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
                style={{
                  color: "white",
                  fontSize: 24,
                  fontWeight: "bold",
                  marginBottom: 4,
                }}
              >
                {Number(cylinder.gas_level_percentage || 0).toFixed(1)}%
              </Text>
              <Text
                style={{
                  color: "#D1D5DB",
                  fontSize: 12,
                }}
              >
                Gas Level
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
                style={{
                  color: "white",
                  fontSize: 24,
                  fontWeight: "bold",
                  marginBottom: 4,
                }}
              >
                {cylinder.predicted_days_remaining || "--"}
              </Text>
              <Text
                style={{
                  color: "#D1D5DB",
                  fontSize: 12,
                }}
              >
                Days Left
              </Text>
            </View>
          </View>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          {/* Current Status */}
          <View
            style={{
              backgroundColor: "white",
              borderRadius: 16,
              padding: 20,
              marginBottom: 20,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 3,
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: "bold",
                color: "#1F2937",
                marginBottom: 16,
              }}
            >
              Current Status
            </Text>

            {/* Gas Level Progress */}
            <View style={{ marginBottom: 20 }}>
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
                    fontSize: 16,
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
                    color: getStatusColor(cylinder.gas_level_percentage || 0),
                  }}
                >
                  {getStatusText(cylinder.gas_level_percentage || 0)}
                </Text>
              </View>

              <View
                style={{
                  height: 12,
                  backgroundColor: "#E5E7EB",
                  borderRadius: 6,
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
                  marginTop: 8,
                }}
              >
                <Text style={{ fontSize: 12, color: "#6B7280" }}>0%</Text>
                <Text style={{ fontSize: 12, color: "#6B7280" }}>
                  {Number(cylinder.gas_weight || 0).toFixed(1)} kg
                </Text>
                <Text style={{ fontSize: 12, color: "#6B7280" }}>
                  {cylinder.max_capacity} kg
                </Text>
              </View>
            </View>

            {/* Sensor Readings */}
            <View
              style={{
                flexDirection: "row",
                gap: 16,
              }}
            >
              <View
                style={{
                  flex: 1,
                  backgroundColor: "#FEF2F2",
                  padding: 16,
                  borderRadius: 12,
                  alignItems: "center",
                }}
              >
                <Thermometer size={24} color="#EF4444" />
                <Text
                  style={{
                    fontSize: 20,
                    fontWeight: "bold",
                    color: "#1F2937",
                    marginTop: 8,
                  }}
                >
                  {Number(cylinder.temperature || 0).toFixed(1)}°C
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: "#6B7280",
                    textAlign: "center",
                  }}
                >
                  Temperature
                </Text>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: "#F0FDF4",
                  padding: 16,
                  borderRadius: 12,
                  alignItems: "center",
                }}
              >
                <Battery size={24} color="#10B981" />
                <Text
                  style={{
                    fontSize: 20,
                    fontWeight: "bold",
                    color: "#1F2937",
                    marginTop: 8,
                  }}
                >
                  {cylinder.battery_level || "--"}%
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: "#6B7280",
                    textAlign: "center",
                  }}
                >
                  Battery
                </Text>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: "#F8FAFC",
                  padding: 16,
                  borderRadius: 12,
                  alignItems: "center",
                }}
              >
                <Clock size={24} color="#6B7280" />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "bold",
                    color: "#1F2937",
                    marginTop: 8,
                    textAlign: "center",
                  }}
                >
                  {formatTimeAgo(cylinder.last_reading)}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: "#6B7280",
                    textAlign: "center",
                  }}
                >
                  Last Update
                </Text>
              </View>
            </View>
          </View>

          {/* Period Selection */}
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
            {periods.map((period) => (
              <TouchableOpacity
                key={period.key}
                style={{
                  flex: 1,
                  backgroundColor:
                    selectedPeriod === period.key ? "#1F2937" : "transparent",
                  paddingVertical: 12,
                  borderRadius: 8,
                  alignItems: "center",
                }}
                onPress={() => setSelectedPeriod(period.key)}
              >
                <Text
                  style={{
                    color: selectedPeriod === period.key ? "white" : "#6B7280",
                    fontWeight: "600",
                  }}
                >
                  {period.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Gas Level Chart */}
          <View
            style={{
              backgroundColor: "white",
              borderRadius: 16,
              padding: 20,
              marginBottom: 20,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 3,
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: "bold",
                color: "#1F2937",
                marginBottom: 16,
              }}
            >
              Gas Level History
            </Text>

            {readingsLoading ? (
              <View
                style={{
                  height: 200,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#6B7280" }}>Loading chart...</Text>
              </View>
            ) : gasLevelData.length > 0 ? (
              <View style={{ height: 200 }}>
                <LineGraph
                  points={gasLevelData}
                  color="#2563EB"
                  animated={true}
                  enablePanGesture={true}
                  style={{
                    width: "100%",
                    height: "100%",
                  }}
                  gradientFillColors={[
                    "rgba(37, 99, 235, 0.2)",
                    "rgba(37, 99, 235, 0)",
                  ]}
                  xLength={gasLevelData.length}
                  height={200}
                  width={screenWidth - 80}
                />
              </View>
            ) : (
              <View
                style={{
                  height: 200,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#6B7280" }}>No data available</Text>
              </View>
            )}
          </View>

          {/* Temperature Chart */}
          <View
            style={{
              backgroundColor: "white",
              borderRadius: 16,
              padding: 20,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 3,
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: "bold",
                color: "#1F2937",
                marginBottom: 16,
              }}
            >
              Temperature History
            </Text>

            {readingsLoading ? (
              <View
                style={{
                  height: 200,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#6B7280" }}>Loading chart...</Text>
              </View>
            ) : temperatureData.length > 0 ? (
              <View style={{ height: 200 }}>
                <LineGraph
                  points={temperatureData}
                  color="#EF4444"
                  animated={true}
                  enablePanGesture={true}
                  style={{
                    width: "100%",
                    height: "100%",
                  }}
                  gradientFillColors={[
                    "rgba(239, 68, 68, 0.2)",
                    "rgba(239, 68, 68, 0)",
                  ]}
                  xLength={temperatureData.length}
                  height={200}
                  width={screenWidth - 80}
                />
              </View>
            ) : (
              <View
                style={{
                  height: 200,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#6B7280" }}>No data available</Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
