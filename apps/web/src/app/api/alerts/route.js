import sql from "@/app/api/utils/sql";

// Get alerts for a user
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const severity = searchParams.get("severity");
    const isResolved = searchParams.get("isResolved");
    const limit = searchParams.get("limit") || "50";

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    let filters = [];
    let params = [userId];
    let paramIndex = 2;

    if (severity) {
      filters.push(`a.severity = $${paramIndex++}`);
      params.push(severity);
    }

    if (isResolved !== null && isResolved !== undefined) {
      filters.push(`a.is_resolved = $${paramIndex++}`);
      params.push(isResolved === "true");
    }

    const whereClause =
      filters.length > 0 ? `AND ${filters.join(" AND ")}` : "";

    const alerts = await sql(
      `
      SELECT 
        a.*,
        gc.name as cylinder_name,
        gc.location as cylinder_location
      FROM alerts a
      JOIN gas_cylinders gc ON gc.id = a.cylinder_id
      WHERE gc.user_id = $1 ${whereClause}
      ORDER BY a.created_at DESC
      LIMIT $${paramIndex}
    `,
      [...params, parseInt(limit)],
    );

    return Response.json({ alerts });
  } catch (error) {
    console.error("Error fetching alerts:", error);
    return Response.json({ error: "Failed to fetch alerts" }, { status: 500 });
  }
}

// Create manual alert
export async function POST(request) {
  try {
    const body = await request.json();
    const { cylinderId, alertType, severity, message } = body;

    if (!cylinderId || !alertType || !message) {
      return Response.json(
        { error: "Cylinder ID, alert type, and message are required" },
        { status: 400 },
      );
    }

    const [alert] = await sql`
      INSERT INTO alerts (cylinder_id, alert_type, severity, message)
      VALUES (${cylinderId}, ${alertType}, ${severity || "MEDIUM"}, ${message})
      RETURNING *
    `;

    return Response.json({ alert }, { status: 201 });
  } catch (error) {
    console.error("Error creating alert:", error);
    return Response.json({ error: "Failed to create alert" }, { status: 500 });
  }
}
