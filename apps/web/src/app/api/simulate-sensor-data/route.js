import sql from "@/app/api/utils/sql";

// Simulate IoT sensor data updates (for demo purposes)
export async function POST(request) {
  try {
    const body = await request.json();
    const { cylinderId } = body;

    if (!cylinderId) {
      return Response.json(
        { error: "Cylinder ID is required" },
        { status: 400 },
      );
    }

    // Get current cylinder data
    const [cylinder] = await sql`
      SELECT * FROM gas_cylinders WHERE id = ${cylinderId}
    `;

    if (!cylinder) {
      return Response.json({ error: "Cylinder not found" }, { status: 404 });
    }

    // Get latest reading
    const [latestReading] = await sql`
      SELECT * FROM sensor_readings 
      WHERE cylinder_id = ${cylinderId} 
      ORDER BY timestamp DESC 
      LIMIT 1
    `;

    // Generate realistic sensor data
    const currentGasLevel = latestReading?.gas_level_percentage || 85;
    const currentTemp = latestReading?.temperature || 25;
    const currentBattery = latestReading?.battery_level || 95;

    // Simulate gradual gas consumption (0.1-0.5% per reading)
    const gasConsumption = Math.random() * 0.4 + 0.1;
    const newGasLevel = Math.max(0, currentGasLevel - gasConsumption);

    // Simulate temperature fluctuation (±2°C)
    const tempChange = (Math.random() - 0.5) * 4;
    const newTemp = Math.max(15, Math.min(45, currentTemp + tempChange));

    // Simulate battery drain (very slow, 0.01-0.05% per reading)
    const batteryDrain = Math.random() * 0.04 + 0.01;
    const newBattery = Math.max(0, currentBattery - batteryDrain);

    // Calculate gas weight based on percentage and max capacity
    const newGasWeight = (newGasLevel / 100) * cylinder.max_capacity;

    // Simulate pressure (2.0-3.0 bar for LPG)
    const newPressure = 2.0 + Math.random() * 1.0;

    // Insert new sensor reading
    const [reading] = await sql`
      INSERT INTO sensor_readings (
        cylinder_id, 
        temperature, 
        gas_level_percentage, 
        gas_weight, 
        battery_level, 
        pressure, 
        valve_status
      )
      VALUES (
        ${cylinderId}, 
        ${newTemp}, 
        ${newGasLevel}, 
        ${newGasWeight}, 
        ${newBattery}, 
        ${newPressure}, 
        ${latestReading?.valve_status || "OPEN"}
      )
      RETURNING *
    `;

    // Update usage analytics
    const dailyConsumption = gasConsumption * 24 * 60; // Assuming readings every minute
    const predictedDaysRemaining = Math.ceil(
      newGasLevel / (dailyConsumption / 100),
    );

    await sql`
      INSERT INTO usage_analytics (
        cylinder_id, 
        daily_consumption, 
        weekly_consumption, 
        monthly_consumption, 
        predicted_days_remaining
      )
      VALUES (
        ${cylinderId}, 
        ${dailyConsumption}, 
        ${dailyConsumption * 7}, 
        ${dailyConsumption * 30}, 
        ${predictedDaysRemaining}
      )
      ON CONFLICT (cylinder_id, analysis_date) 
      DO UPDATE SET 
        daily_consumption = EXCLUDED.daily_consumption,
        weekly_consumption = EXCLUDED.weekly_consumption,
        monthly_consumption = EXCLUDED.monthly_consumption,
        predicted_days_remaining = EXCLUDED.predicted_days_remaining
    `;

    // Check for alerts (reuse logic from sensor-readings route)
    await checkAndCreateAlerts(cylinderId, reading);

    return Response.json(
      {
        reading,
        message: "Sensor data simulated successfully",
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error simulating sensor data:", error);
    return Response.json(
      { error: "Failed to simulate sensor data" },
      { status: 500 },
    );
  }
}

// Helper function to check for alert conditions (copied from sensor-readings route)
async function checkAndCreateAlerts(cylinderId, reading) {
  try {
    // Get notification settings for this cylinder's user
    const [settings] = await sql`
      SELECT ns.* 
      FROM notification_settings ns
      JOIN gas_cylinders gc ON gc.user_id = ns.user_id
      WHERE gc.id = ${cylinderId}
    `;

    if (!settings) return;

    const alerts = [];

    // Temperature alert
    if (
      reading.temperature &&
      reading.temperature > settings.temperature_threshold
    ) {
      alerts.push({
        cylinderId,
        alertType: "TEMPERATURE_HIGH",
        severity:
          reading.temperature > settings.temperature_threshold + 10
            ? "CRITICAL"
            : "HIGH",
        message: `High temperature detected: ${reading.temperature.toFixed(1)}°C (threshold: ${settings.temperature_threshold}°C)`,
      });
    }

    // Low gas alert
    if (
      reading.gas_level_percentage &&
      reading.gas_level_percentage <= settings.low_gas_threshold
    ) {
      alerts.push({
        cylinderId,
        alertType: "GAS_LOW",
        severity: reading.gas_level_percentage <= 5 ? "CRITICAL" : "MEDIUM",
        message: `Low gas level: ${reading.gas_level_percentage.toFixed(1)}% remaining`,
      });
    }

    // Low battery alert
    if (reading.battery_level && reading.battery_level <= 20) {
      alerts.push({
        cylinderId,
        alertType: "BATTERY_LOW",
        severity: reading.battery_level <= 10 ? "HIGH" : "MEDIUM",
        message: `Low battery level: ${reading.battery_level.toFixed(1)}%`,
      });
    }

    // Insert alerts (only if they don't already exist recently)
    for (const alert of alerts) {
      // Check if similar alert exists in the last hour
      const [existingAlert] = await sql`
        SELECT id FROM alerts 
        WHERE cylinder_id = ${alert.cylinderId} 
        AND alert_type = ${alert.alertType}
        AND created_at > NOW() - INTERVAL '1 hour'
        AND is_resolved = false
      `;

      if (!existingAlert) {
        await sql`
          INSERT INTO alerts (cylinder_id, alert_type, severity, message)
          VALUES (${alert.cylinderId}, ${alert.alertType}, ${alert.severity}, ${alert.message})
        `;
      }
    }
  } catch (error) {
    console.error("Error checking alerts:", error);
  }
}
