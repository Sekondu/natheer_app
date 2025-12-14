import sql from "@/app/api/utils/sql";

// Get all cylinders for a user
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    const cylinders = await sql`
      SELECT 
        gc.*,
        sr.temperature,
        sr.gas_level_percentage,
        sr.gas_weight,
        sr.battery_level,
        sr.pressure,
        sr.valve_status,
        sr.timestamp as last_reading,
        ua.predicted_days_remaining
      FROM gas_cylinders gc
      LEFT JOIN LATERAL (
        SELECT * FROM sensor_readings 
        WHERE cylinder_id = gc.id 
        ORDER BY timestamp DESC 
        LIMIT 1
      ) sr ON true
      LEFT JOIN LATERAL (
        SELECT * FROM usage_analytics 
        WHERE cylinder_id = gc.id 
        ORDER BY analysis_date DESC 
        LIMIT 1
      ) ua ON true
      WHERE gc.user_id = ${userId} AND gc.is_active = true
      ORDER BY gc.created_at DESC
    `;

    return Response.json({ cylinders });
  } catch (error) {
    console.error("Error fetching cylinders:", error);
    return Response.json(
      { error: "Failed to fetch cylinders" },
      { status: 500 },
    );
  }
}

// Create a new cylinder
export async function POST(request) {
  try {
    const body = await request.json();
    const { userId, deviceId, name, location, cylinderType, maxCapacity } =
      body;

    if (!userId || !deviceId || !name) {
      return Response.json(
        { error: "User ID, device ID, and name are required" },
        { status: 400 },
      );
    }

    const [cylinder] = await sql`
      INSERT INTO gas_cylinders (user_id, device_id, name, location, cylinder_type, max_capacity)
      VALUES (${userId}, ${deviceId}, ${name}, ${location || null}, ${cylinderType || "LPG"}, ${maxCapacity || 14.2})
      RETURNING *
    `;

    return Response.json({ cylinder }, { status: 201 });
  } catch (error) {
    console.error("Error creating cylinder:", error);
    if (error.code === "23505") {
      // Unique constraint violation
      return Response.json(
        { error: "Device ID already exists" },
        { status: 409 },
      );
    }
    return Response.json(
      { error: "Failed to create cylinder" },
      { status: 500 },
    );
  }
}
