import sql from "@/app/api/utils/sql";

// Get a specific cylinder with latest readings
export async function GET(request, { params }) {
  try {
    const { id } = params;

    const [cylinder] = await sql`
      SELECT 
        gc.*,
        sr.temperature,
        sr.gas_level_percentage,
        sr.gas_weight,
        sr.battery_level,
        sr.pressure,
        sr.valve_status,
        sr.timestamp as last_reading,
        ua.predicted_days_remaining,
        ua.daily_consumption,
        ua.weekly_consumption,
        ua.monthly_consumption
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
      WHERE gc.id = ${id}
    `;

    if (!cylinder) {
      return Response.json({ error: "Cylinder not found" }, { status: 404 });
    }

    return Response.json({ cylinder });
  } catch (error) {
    console.error("Error fetching cylinder:", error);
    return Response.json(
      { error: "Failed to fetch cylinder" },
      { status: 500 },
    );
  }
}

// Update cylinder information
export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();
    const { name, location, cylinderType, maxCapacity, isActive } = body;

    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (name !== undefined) {
      updateFields.push(`name = $${paramIndex++}`);
      updateValues.push(name);
    }
    if (location !== undefined) {
      updateFields.push(`location = $${paramIndex++}`);
      updateValues.push(location);
    }
    if (cylinderType !== undefined) {
      updateFields.push(`cylinder_type = $${paramIndex++}`);
      updateValues.push(cylinderType);
    }
    if (maxCapacity !== undefined) {
      updateFields.push(`max_capacity = $${paramIndex++}`);
      updateValues.push(maxCapacity);
    }
    if (isActive !== undefined) {
      updateFields.push(`is_active = $${paramIndex++}`);
      updateValues.push(isActive);
    }

    if (updateFields.length === 0) {
      return Response.json({ error: "No fields to update" }, { status: 400 });
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    updateValues.push(id);

    const query = `
      UPDATE gas_cylinders 
      SET ${updateFields.join(", ")} 
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const [cylinder] = await sql(query, updateValues);

    if (!cylinder) {
      return Response.json({ error: "Cylinder not found" }, { status: 404 });
    }

    return Response.json({ cylinder });
  } catch (error) {
    console.error("Error updating cylinder:", error);
    return Response.json(
      { error: "Failed to update cylinder" },
      { status: 500 },
    );
  }
}

// Delete cylinder
export async function DELETE(request, { params }) {
  try {
    const { id } = params;

    const [cylinder] = await sql`
      DELETE FROM gas_cylinders 
      WHERE id = ${id}
      RETURNING *
    `;

    if (!cylinder) {
      return Response.json({ error: "Cylinder not found" }, { status: 404 });
    }

    return Response.json({ message: "Cylinder deleted successfully" });
  } catch (error) {
    console.error("Error deleting cylinder:", error);
    return Response.json(
      { error: "Failed to delete cylinder" },
      { status: 500 },
    );
  }
}
