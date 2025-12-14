import sql from "@/app/api/utils/sql";

// Get device commands for a cylinder
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const cylinderId = searchParams.get("cylinderId");
    const status = searchParams.get("status");

    if (!cylinderId) {
      return Response.json(
        { error: "Cylinder ID is required" },
        { status: 400 },
      );
    }

    let statusFilter = "";
    const params = [cylinderId];

    if (status) {
      statusFilter = "AND status = $2";
      params.push(status);
    }

    const commands = await sql(
      `
      SELECT * FROM device_commands 
      WHERE cylinder_id = $1 ${statusFilter}
      ORDER BY created_at DESC 
      LIMIT 50
    `,
      params,
    );

    return Response.json({ commands });
  } catch (error) {
    console.error("Error fetching device commands:", error);
    return Response.json(
      { error: "Failed to fetch device commands" },
      { status: 500 },
    );
  }
}

// Send command to device (valve control, etc.)
export async function POST(request) {
  try {
    const body = await request.json();
    const { cylinderId, commandType, commandData } = body;

    if (!cylinderId || !commandType) {
      return Response.json(
        { error: "Cylinder ID and command type are required" },
        { status: 400 },
      );
    }

    // Validate command type
    const validCommands = ["VALVE_OPEN", "VALVE_CLOSE", "RESET", "CALIBRATE"];
    if (!validCommands.includes(commandType)) {
      return Response.json({ error: "Invalid command type" }, { status: 400 });
    }

    // Check if cylinder exists and is active
    const [cylinder] = await sql`
      SELECT id, is_active FROM gas_cylinders 
      WHERE id = ${cylinderId}
    `;

    if (!cylinder) {
      return Response.json({ error: "Cylinder not found" }, { status: 404 });
    }

    if (!cylinder.is_active) {
      return Response.json(
        { error: "Cylinder is not active" },
        { status: 400 },
      );
    }

    // Create command record
    const [command] = await sql`
      INSERT INTO device_commands (cylinder_id, command_type, command_data, status)
      VALUES (${cylinderId}, ${commandType}, ${JSON.stringify(commandData || {})}, 'PENDING')
      RETURNING *
    `;

    // In a real implementation, you would send this command to the IoT device
    // For now, we'll simulate immediate acknowledgment for valve commands
    if (commandType.startsWith("VALVE_")) {
      setTimeout(async () => {
        try {
          await sql`
            UPDATE device_commands 
            SET status = 'ACKNOWLEDGED', acknowledged_at = CURRENT_TIMESTAMP
            WHERE id = ${command.id}
          `;

          // Update the valve status in the latest sensor reading
          const newValveStatus =
            commandType === "VALVE_OPEN" ? "OPEN" : "CLOSED";
          await sql`
            INSERT INTO sensor_readings (cylinder_id, valve_status)
            VALUES (${cylinderId}, ${newValveStatus})
          `;
        } catch (error) {
          console.error("Error updating command status:", error);
        }
      }, 1000); // Simulate 1 second delay
    }

    return Response.json({ command }, { status: 201 });
  } catch (error) {
    console.error("Error creating device command:", error);
    return Response.json(
      { error: "Failed to create device command" },
      { status: 500 },
    );
  }
}
