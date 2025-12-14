import sql from "@/app/api/utils/sql";

// Get notification settings for a user
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    const [settings] = await sql`
      SELECT * FROM notification_settings 
      WHERE user_id = ${userId}
    `;

    if (!settings) {
      // Create default settings if none exist
      const [newSettings] = await sql`
        INSERT INTO notification_settings (user_id)
        VALUES (${userId})
        RETURNING *
      `;
      return Response.json({ settings: newSettings });
    }

    return Response.json({ settings });
  } catch (error) {
    console.error("Error fetching notification settings:", error);
    return Response.json(
      { error: "Failed to fetch notification settings" },
      { status: 500 },
    );
  }
}

// Update notification settings
export async function PUT(request) {
  try {
    const body = await request.json();
    const {
      userId,
      smsEnabled,
      emailEnabled,
      pushEnabled,
      temperatureThreshold,
      lowGasThreshold,
    } = body;

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (smsEnabled !== undefined) {
      updateFields.push(`sms_enabled = $${paramIndex++}`);
      updateValues.push(smsEnabled);
    }
    if (emailEnabled !== undefined) {
      updateFields.push(`email_enabled = $${paramIndex++}`);
      updateValues.push(emailEnabled);
    }
    if (pushEnabled !== undefined) {
      updateFields.push(`push_enabled = $${paramIndex++}`);
      updateValues.push(pushEnabled);
    }
    if (temperatureThreshold !== undefined) {
      updateFields.push(`temperature_threshold = $${paramIndex++}`);
      updateValues.push(temperatureThreshold);
    }
    if (lowGasThreshold !== undefined) {
      updateFields.push(`low_gas_threshold = $${paramIndex++}`);
      updateValues.push(lowGasThreshold);
    }

    if (updateFields.length === 0) {
      return Response.json({ error: "No fields to update" }, { status: 400 });
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    updateValues.push(userId);

    const query = `
      UPDATE notification_settings 
      SET ${updateFields.join(", ")} 
      WHERE user_id = $${paramIndex}
      RETURNING *
    `;

    const [settings] = await sql(query, updateValues);

    if (!settings) {
      return Response.json({ error: "Settings not found" }, { status: 404 });
    }

    return Response.json({ settings });
  } catch (error) {
    console.error("Error updating notification settings:", error);
    return Response.json(
      { error: "Failed to update notification settings" },
      { status: 500 },
    );
  }
}
