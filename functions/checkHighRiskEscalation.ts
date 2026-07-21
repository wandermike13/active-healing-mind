import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req: Request) => {
  const base44 = createClientFromRequest(req);

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    // Silently ignore or handle bad JSON
  }

  const { userId, movementSessionId } = body;

  if (!userId || !movementSessionId) {
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Missing required fields: userId, movementSessionId',
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    // 1. Query ScreenEvent for this session where event_type = 'screen_on' AND speed_at_event_kmh >= 30
    // Note: The UI layer translates 'on' -> 'screen_on' and 'off' -> 'screen_off' before writing.
    // Let's filter records for the current session.
    const screenEvents: any[] = await base44.entities.ScreenEvent.filter({
      movement_session_id: movementSessionId,
    });

    // Filter programmatically for event_type === 'screen_on' and speed_at_event_kmh >= 30
    const highSpeedScreenOns = screenEvents.filter((ev: any) => {
      const typeMatches = ev.event_type === 'screen_on' || ev.event_type === 'on';
      const speedMatches = ev.speed_at_event_kmh !== undefined && ev.speed_at_event_kmh >= 30;
      return typeMatches && speedMatches;
    });

    const count = highSpeedScreenOns.length;

    if (count >= 3) {
      // 2. Find OversightRelationship for this user where consent_status = 'active'
      const relationships: any[] = await base44.entities.OversightRelationship.filter({
        monitored_user_id: userId,
        consent_status: 'active',
      });

      if (relationships.length > 0) {
        // Find the user's name or display name to construct a rich message.
        // We can check if there's a user profile or fall back to 'User'.
        let userDisplayName = 'User';
        try {
          // Let's see if we can find a user's display name or username.
          // Since there is no User entity listed, we'll try to find any existing record referencing the user,
          // or just fallback to 'Monitored User' or simply 'User'. Let's check the database if needed, or query profile.
          const profile = await base44.entities.LeaderboardEntry.filter({ user_id: userId });
          if (profile && profile.length > 0 && profile[0].display_name) {
            userDisplayName = profile[0].display_name;
          }
        } catch (profileErr) {
          console.warn('Failed to retrieve user display name:', profileErr);
        }

        // For each active relationship, create an AlertNotification record
        for (const rel of relationships) {
          await base44.entities.AlertNotification.create({
            oversight_relationship_id: rel.id,
            alert_type: 'high_risk_session',
            severity: 'critical',
            message: `SAFETY ALERT: ${userDisplayName} triggered ${count} high-speed screen-on events in a single session. Immediate review recommended.`,
            monitored_user_id: userId,
            oversight_user_id: rel.oversight_user_id || null,
            delivered_at: new Date().toISOString(),
          });
        }

        return new Response(
          JSON.stringify({
            success: true,
            escalated: true,
            alertCount: count,
            relationshipsNotified: relationships.length,
          }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        escalated: false,
        alertCount: count,
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: err.message,
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
