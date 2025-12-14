import sql from "@/app/api/utils/sql";

// Resolve an alert
export async function PUT(request, { params }) {
  try {
    const { id } = params;

    const [alert] = await sql`
      UPDATE alerts 
      SET is_resolved = true, resolved_at = CURRENT_TIMESTAMP
      WHERE id = ${id}
      RETURNING *
    `;

    if (!alert) {
      return Response.json({ error: "Alert not found" }, { status: 404 });
    }

    return Response.json({ alert });
  } catch (error) {
    console.error("Error resolving alert:", error);
    return Response.json({ error: "Failed to resolve alert" }, { status: 500 });
  }
}
