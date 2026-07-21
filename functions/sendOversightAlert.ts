// Life Dog — Oversight Alert Dispatcher
// Sends real-time alerts to oversight accounts via configured channels

import { base44 } from "@base44/sdk";

export default async function handler(req: Request) {
  const {
    monitoredUserId,
    alertType,
    severity,
    message,
    oversightRelationshipId,
    channel,
  } = await req.json();

  // Log the alert notification
  const alert = await base44.entities.AlertNotification.create({
    oversight_relationship_id: oversightRelationshipId,
    alert_type: alertType,
    severity,
    message,
    monitored_user_id: monitoredUserId,
    delivered_at: new Date().toISOString(),
    channel,
  });

  // Channel routing would be handled by the mobile app / webhook layer
  // This function records the alert and returns routing instructions
  return Response.json({
    alertId: alert.id,
    channel,
    severity,
    message,
    dispatched: true,
    note: "Alert logged. Mobile push / SMS / WhatsApp delivery handled by the client channel layer.",
  });
}
