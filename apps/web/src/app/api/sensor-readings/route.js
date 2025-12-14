import sql from "@/app/api/utils/sql";

// Get sensor readings for a cylinder
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const cylinderId = searchParams.get("cylinderId");
    const period = searchParams.get("period") || "7d"; // 24h, 7d, 30d
    const limit = searchParams.get("limit") || "100";

    if (!cylinderId) {
      return Response.json(
        { error: "Cylinder ID is required" },
        { status: 400 },
      );
    }

    let timeFilter = "";
    switch (period) {
      case "24h":
        timeFilter = "AND timestamp >= NOW() - INTERVAL '24 hours'";
        break;
      case "7d":
        timeFilter = "AND timestamp >= NOW() - INTERVAL '7 days'";
        break;
      case "30d":
        timeFilter = "AND timestamp >= NOW() - INTERVAL '30 days'";
        break;
      default:
        timeFilter = "AND timestamp >= NOW() - INTERVAL '7 days'";
    }

    const readings = await sql(
      `
      SELECT 
        id,
        temperature,
        gas_level_percentage,
        gas_weight,
        battery_level,
        pressure,
        valve_status,
        timestamp
      FROM sensor_readings 
      WHERE cylinder_id = $1 ${timeFilter}
      ORDER BY timestamp DESC 
      LIMIT $2
    `,
      [cylinderId, parseInt(limit)],
    );

    return Response.json({ readings });
  } catch (error) {
    console.error("Error fetching sensor readings:", error);
    return Response.json(
      { error: "Failed to fetch sensor readings" },
      { status: 500 },
    );
  }
}

// Add new sensor reading (typically called by IoT device)
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      cylinderId,
      temperature,
      gasLevelPercentage,
      gasWeight,
      batteryLevel,
      pressure,
      valveStatus,
    } = body;

    if (!cylinderId) {
      return Response.json(
        { error: "Cylinder ID is required" },
        { status: 400 },
      );
    }

    // Insert new reading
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
        ${temperature || null}, 
        ${gasLevelPercentage || null}, 
        ${gasWeight || null}, 
        ${batteryLevel || null}, 
        ${pressure || null}, 
        ${valveStatus || "CLOSED"}
      )
      RETURNING *
    `;

    // Check for alerts
    await checkAndCreateAlerts(cylinderId, reading);

    return Response.json({ reading }, { status: 201 });
  } catch (error) {
    console.error("Error creating sensor reading:", error);
    return Response.json(
      { error: "Failed to create sensor reading" },
      { status: 500 },
    );
  }
}

// Helper function to check for alert conditions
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
        message: `High temperature detected: ${reading.temperature}°C (threshold: ${settings.temperature_threshold}°C)`,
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
        message: `Low gas level: ${reading.gas_level_percentage}% remaining`,
      });
    }

    // Low battery alert
    if (reading.battery_level && reading.battery_level <= 20) {
      alerts.push({
        cylinderId,
        alertType: "BATTERY_LOW",
        severity: reading.battery_level <= 10 ? "HIGH" : "MEDIUM",
        message: `Low battery level: ${reading.battery_level}%`,
      });
    }

    // Insert alerts
    for (const alert of alerts) {
      await sql`
        INSERT INTO alerts (cylinder_id, alert_type, severity, message)
        VALUES (${alert.cylinderId}, ${alert.alertType}, ${alert.severity}, ${alert.message})
      `;
    }
  } catch (error) {
    console.error("Error checking alerts:", error);
  }
}
