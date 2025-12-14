import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import KeyboardAvoidingAnimatedView from "@/components/KeyboardAvoidingAnimatedView";
import { Plus, MapPin, Tag, Gauge, Wifi } from "lucide-react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";

export default function AddCylinder() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    name: "",
    location: "",
    deviceId: "",
    cylinderType: "LPG",
    maxCapacity: "14.2",
  });

  // Mock user ID
  const userId = 1;

  // Create cylinder mutation
  const createCylinderMutation = useMutation({
    mutationFn: async (cylinderData) => {
      const response = await fetch("/api/cylinders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          ...cylinderData,
          maxCapacity: parseFloat(cylinderData.maxCapacity),
        }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create cylinder");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cylinders"] });
      Alert.alert("Success", "Cylinder added successfully!", [
        {
          text: "OK",
          onPress: () => {
            setFormData({
              name: "",
              location: "",
              deviceId: "",
              cylinderType: "LPG",
              maxCapacity: "14.2",
            });
            router.push("/(tabs)");
          },
        },
      ]);
    },
    onError: (error) => {
      Alert.alert("Error", error.message);
    },
  });

  const handleSubmit = () => {
    // Validation
    if (!formData.name.trim()) {
      Alert.alert("Error", "Please enter a cylinder name");
      return;
    }
    if (!formData.deviceId.trim()) {
      Alert.alert("Error", "Please enter a device ID");
      return;
    }
    if (
      !formData.maxCapacity.trim() ||
      isNaN(parseFloat(formData.maxCapacity))
    ) {
      Alert.alert("Error", "Please enter a valid capacity");
      return;
    }

    createCylinderMutation.mutate(formData);
  };

  const cylinderTypes = [
    { value: "LPG", label: "LPG (Liquefied Petroleum Gas)" },
    { value: "Natural Gas", label: "Natural Gas" },
    { value: "Propane", label: "Propane" },
    { value: "Butane", label: "Butane" },
  ];

  return (
    <KeyboardAvoidingAnimatedView style={{ flex: 1 }} behavior="padding">
      <View style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <LinearGradient
            colors={["#10B981", "#059669"]}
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
              Add Cylinder
            </Text>
            <Text
              style={{
                fontSize: 16,
                color: "#A7F3D0",
                opacity: 0.9,
              }}
            >
              Register a new gas cylinder
            </Text>
          </LinearGradient>

          <View style={{ padding: 20 }}>
            {/* Form */}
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
              {/* Cylinder Name */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: "#1F2937",
                    marginBottom: 8,
                  }}
                >
                  Cylinder Name *
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#F9FAFB",
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                  }}
                >
                  <Tag size={20} color="#6B7280" />
                  <TextInput
                    style={{
                      flex: 1,
                      marginLeft: 12,
                      fontSize: 16,
                      color: "#1F2937",
                    }}
                    placeholder="e.g., Kitchen Cylinder"
                    value={formData.name}
                    onChangeText={(text) =>
                      setFormData({ ...formData, name: text })
                    }
                  />
                </View>
              </View>

              {/* Location */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: "#1F2937",
                    marginBottom: 8,
                  }}
                >
                  Location
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#F9FAFB",
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                  }}
                >
                  <MapPin size={20} color="#6B7280" />
                  <TextInput
                    style={{
                      flex: 1,
                      marginLeft: 12,
                      fontSize: 16,
                      color: "#1F2937",
                    }}
                    placeholder="e.g., Kitchen, Basement"
                    value={formData.location}
                    onChangeText={(text) =>
                      setFormData({ ...formData, location: text })
                    }
                  />
                </View>
              </View>

              {/* Device ID */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: "#1F2937",
                    marginBottom: 8,
                  }}
                >
                  Device ID *
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#F9FAFB",
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                  }}
                >
                  <Wifi size={20} color="#6B7280" />
                  <TextInput
                    style={{
                      flex: 1,
                      marginLeft: 12,
                      fontSize: 16,
                      color: "#1F2937",
                    }}
                    placeholder="e.g., NAV001"
                    value={formData.deviceId}
                    onChangeText={(text) =>
                      setFormData({ ...formData, deviceId: text.toUpperCase() })
                    }
                    autoCapitalize="characters"
                  />
                </View>
                <Text
                  style={{
                    fontSize: 12,
                    color: "#6B7280",
                    marginTop: 4,
                  }}
                >
                  Enter the unique ID found on your IoT sensor device
                </Text>
              </View>

              {/* Cylinder Type */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: "#1F2937",
                    marginBottom: 12,
                  }}
                >
                  Gas Type
                </Text>
                <View style={{ gap: 8 }}>
                  {cylinderTypes.map((type) => (
                    <TouchableOpacity
                      key={type.value}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        backgroundColor:
                          formData.cylinderType === type.value
                            ? "#EBF8FF"
                            : "#F9FAFB",
                        borderWidth: 1,
                        borderColor:
                          formData.cylinderType === type.value
                            ? "#2563EB"
                            : "#E5E7EB",
                        borderRadius: 12,
                        paddingHorizontal: 16,
                        paddingVertical: 12,
                      }}
                      onPress={() =>
                        setFormData({ ...formData, cylinderType: type.value })
                      }
                    >
                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 10,
                          borderWidth: 2,
                          borderColor:
                            formData.cylinderType === type.value
                              ? "#2563EB"
                              : "#D1D5DB",
                          backgroundColor:
                            formData.cylinderType === type.value
                              ? "#2563EB"
                              : "transparent",
                          marginRight: 12,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {formData.cylinderType === type.value && (
                          <View
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 4,
                              backgroundColor: "white",
                            }}
                          />
                        )}
                      </View>
                      <Text
                        style={{
                          fontSize: 16,
                          color:
                            formData.cylinderType === type.value
                              ? "#2563EB"
                              : "#1F2937",
                          fontWeight:
                            formData.cylinderType === type.value
                              ? "600"
                              : "400",
                        }}
                      >
                        {type.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Max Capacity */}
              <View style={{ marginBottom: 24 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: "#1F2937",
                    marginBottom: 8,
                  }}
                >
                  Maximum Capacity (kg)
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#F9FAFB",
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                  }}
                >
                  <Gauge size={20} color="#6B7280" />
                  <TextInput
                    style={{
                      flex: 1,
                      marginLeft: 12,
                      fontSize: 16,
                      color: "#1F2937",
                    }}
                    placeholder="14.2"
                    value={formData.maxCapacity}
                    onChangeText={(text) =>
                      setFormData({ ...formData, maxCapacity: text })
                    }
                    keyboardType="decimal-pad"
                  />
                  <Text
                    style={{
                      fontSize: 16,
                      color: "#6B7280",
                      marginLeft: 8,
                    }}
                  >
                    kg
                  </Text>
                </View>
              </View>

              {/* Submit Button */}
              <TouchableOpacity
                style={{
                  backgroundColor: "#10B981",
                  paddingVertical: 16,
                  borderRadius: 12,
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 8,
                  opacity: createCylinderMutation.isLoading ? 0.7 : 1,
                }}
                onPress={handleSubmit}
                disabled={createCylinderMutation.isLoading}
              >
                <Plus size={20} color="white" />
                <Text
                  style={{
                    color: "white",
                    fontSize: 16,
                    fontWeight: "600",
                  }}
                >
                  {createCylinderMutation.isLoading
                    ? "Adding..."
                    : "Add Cylinder"}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Info Card */}
            <View
              style={{
                backgroundColor: "#EBF8FF",
                borderRadius: 12,
                padding: 16,
                marginTop: 20,
                borderLeftWidth: 4,
                borderLeftColor: "#2563EB",
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#1E40AF",
                  marginBottom: 8,
                }}
              >
                Setup Instructions
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: "#1E40AF",
                  lineHeight: 20,
                }}
              >
                1. Install the IoT sensor on your gas cylinder{"\n"}
                2. Connect the sensor to your Wi-Fi network{"\n"}
                3. Note down the device ID from the sensor{"\n"}
                4. Fill in the form above and add your cylinder{"\n"}
                5. Start monitoring your gas usage!
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingAnimatedView>
  );
}
