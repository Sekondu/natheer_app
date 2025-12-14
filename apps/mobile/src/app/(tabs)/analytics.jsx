import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { LineGraph } from "react-native-graph";
import {
  TrendingDown,
  TrendingUp,
  Calendar,
  BarChart3,
  Activity,
} from "lucide-react-native";
import { useQuery } from "@tanstack/react-query";

const { width: screenWidth } = Dimensions.get("window");

export default function Analytics() {
  const insets = useSafeAreaInsets();
  const [selectedPeriod, setSelectedPeriod] = useState("7d");
  const [selectedCylinder, setSelectedCylinder] = useState(1);

  // Mock user ID
  const userId = 1;

  // Fetch cylinders for selection
  const { data: cylindersData } = useQuery({
    queryKey: ["cylinders", userId],
    queryFn: async () => {
      const response = await fetch(`/api/cylinders?userId=${userId}`);
      if (!response.ok) throw new Error("Failed to fetch cylinders");
      return response.json();
    },
  });

  // Fetch sensor readings for charts
  const { data: readingsData, isLoading } = useQuery({
    queryKey: ["sensor-readings", selectedCylinder, selectedPeriod],
    queryFn: async () => {
      const response = await fetch(
        `/api/sensor-readings?cylinderId=${selectedCylinder}&period=${selectedPeriod}&limit=100`,
      );
      if (!response.ok) throw new Error("Failed to fetch readings");
      return response.json();
    },
    enabled: !!selectedCylinder,
  });

  const cylinders = cylindersData?.cylinders || [];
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

  const batteryData = readings
    .filter((r) => r.battery_level !== null)
    .map((reading) => ({
      date: new Date(reading.timestamp),
      value: reading.battery_level,
    }))
    .reverse();

  const periods = [
    { key: "24h", label: "24H" },
    { key: "7d", label: "7D" },
    { key: "30d", label: "30D" },
  ];

  const selectedCylinderData = cylinders.find((c) => c.id === selectedCylinder);

  const calculateTrend = (data) => {
    if (data.length < 2) return 0;
    const recent = data.slice(-5);
    const older = data.slice(-10, -5);

    const recentAvg =
      recent.reduce((sum, item) => sum + item.value, 0) / recent.length;
    const olderAvg =
      older.reduce((sum, item) => sum + item.value, 0) / older.length;

    return ((recentAvg - olderAvg) / olderAvg) * 100;
  };

  const gasLevelTrend = calculateTrend(gasLevelData);
  const temperatureTrend = calculateTrend(temperatureData);

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient
          colors={["#7C3AED", "#5B21B6"]}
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
            Analytics
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: "#DDD6FE",
              opacity: 0.9,
            }}
          >
            Usage trends and insights
          </Text>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          {/* Cylinder Selection */}
          <View style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                color: "#1F2937",
                marginBottom: 12,
              }}
            >
              Select Cylinder
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: "row", gap: 12 }}>
                {cylinders.map((cylinder) => (
                  <TouchableOpacity
                    key={cylinder.id}
                    style={{
                      backgroundColor:
                        selectedCylinder === cylinder.id ? "#7C3AED" : "white",
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor:
                        selectedCylinder === cylinder.id
                          ? "#7C3AED"
                          : "#E5E7EB",
                      minWidth: 120,
                    }}
                    onPress={() => setSelectedCylinder(cylinder.id)}
                  >
                    <Text
                      style={{
                        color:
                          selectedCylinder === cylinder.id
                            ? "white"
                            : "#1F2937",
                        fontWeight: "600",
                        textAlign: "center",
                      }}
                    >
                      {cylinder.name}
                    </Text>
                    <Text
                      style={{
                        color:
                          selectedCylinder === cylinder.id
                            ? "#DDD6FE"
                            : "#6B7280",
                        fontSize: 12,
                        textAlign: "center",
                        marginTop: 2,
                      }}
                    >
                      {cylinder.location}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Period Selection */}
          <View style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                color: "#1F2937",
                marginBottom: 12,
              }}
            >
              Time Period
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              {periods.map((period) => (
                <TouchableOpacity
                  key={period.key}
                  style={{
                    backgroundColor:
                      selectedPeriod === period.key ? "#7C3AED" : "white",
                    paddingHorizontal: 20,
                    paddingVertical: 10,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor:
                      selectedPeriod === period.key ? "#7C3AED" : "#E5E7EB",
                  }}
                  onPress={() => setSelectedPeriod(period.key)}
                >
                  <Text
                    style={{
                      color:
                        selectedPeriod === period.key ? "white" : "#1F2937",
                      fontWeight: "600",
                    }}
                  >
                    {period.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Summary Cards */}
          {selectedCylinderData && (
            <View
              style={{
                flexDirection: "row",
                gap: 12,
                marginBottom: 24,
              }}
            >
              <View
                style={{
                  flex: 1,
                  backgroundColor: "white",
                  padding: 16,
                  borderRadius: 12,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 2,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <Activity size={16} color="#7C3AED" />
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#6B7280",
                      marginLeft: 6,
                    }}
                  >
                    Current Level
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: "#1F2937",
                  }}
                >
                  {Number(
                    selectedCylinderData.gas_level_percentage || 0,
                  ).toFixed(1)}
                  %
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginTop: 4,
                  }}
                >
                  {gasLevelTrend > 0 ? (
                    <TrendingUp size={12} color="#10B981" />
                  ) : (
                    <TrendingDown size={12} color="#EF4444" />
                  )}
                  <Text
                    style={{
                      fontSize: 12,
                      color: gasLevelTrend > 0 ? "#10B981" : "#EF4444",
                      marginLeft: 4,
                    }}
                  >
                    {Math.abs(gasLevelTrend).toFixed(1)}%
                  </Text>
                </View>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: "white",
                  padding: 16,
                  borderRadius: 12,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 2,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <Calendar size={16} color="#F59E0B" />
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#6B7280",
                      marginLeft: 6,
                    }}
                  >
                    Days Left
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: "#1F2937",
                  }}
                >
                  {selectedCylinderData.predicted_days_remaining || "--"}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: "#6B7280",
                    marginTop: 4,
                  }}
                >
                  Estimated
                </Text>
              </View>
            </View>
          )}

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
              Gas Level Trend
            </Text>

            {isLoading ? (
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
                  color="#7C3AED"
                  animated={true}
                  enablePanGesture={true}
                  style={{
                    width: "100%",
                    height: "100%",
                  }}
                  gradientFillColors={[
                    "rgba(124, 58, 237, 0.2)",
                    "rgba(124, 58, 237, 0)",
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
              Temperature Trend
            </Text>

            {isLoading ? (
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

          {/* Battery Level Chart */}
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
              Battery Level
            </Text>

            {isLoading ? (
              <View
                style={{
                  height: 200,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#6B7280" }}>Loading chart...</Text>
              </View>
            ) : batteryData.length > 0 ? (
              <View style={{ height: 200 }}>
                <LineGraph
                  points={batteryData}
                  color="#10B981"
                  animated={true}
                  enablePanGesture={true}
                  style={{
                    width: "100%",
                    height: "100%",
                  }}
                  gradientFillColors={[
                    "rgba(16, 185, 129, 0.2)",
                    "rgba(16, 185, 129, 0)",
                  ]}
                  xLength={batteryData.length}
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
