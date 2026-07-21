// Life Dog — Intervention Engine
// Evaluates applicable intervention rules, fires the highest-priority action,
// and logs the event to InterventionEvent.
//
// Expected payload:
// {
//   userId: string,
//   movementSessionId: string,
//   screenEventId: string,
//   mode: "walking" | "jogging" | "cycling" | "driving",
//   speedKmh: number,
//   currentHour: number,   // 0–23 in user local time
//   lat?: number,
//   lng?: number
// }

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req: Request) => {
  const base44 = createClientFromRequest(req);

  let body: any = {};
  try { body = await req.json(); } catch {}

  const { userId, movementSessionId, screenEventId, mode, speedKmh, currentHour, lat, lng } = body;

  if (!userId || !mode || speedKmh === undefined || currentHour === undefined) {
    return new Response(JSON.stringify({
      success: false,
      error: 'Missing required fields: userId, mode, speedKmh, currentHour',
    }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  try {
    // Fetch all active rules
    const allRules: any[] = await base44.entities.InterventionRule.filter({ is_active: true });

    // Filter to rules applicable to this user, mode, and time window
    const applicable = allRules.filter((rule: any) => {
      const targetMatch = !rule.target_user_ids?.length || rule.target_user_ids.includes(userId);
      const modeMatch   = !rule.movement_modes?.length  || rule.movement_modes.includes(mode);
      const timeMatch   =
        !rule.time_of_day_start ||
        (currentHour >= parseInt(rule.time_of_day_start) &&
         currentHour <  parseInt(rule.time_of_day_end));
      return targetMatch && modeMatch && timeMatch;
    });

    if (!applicable.length) {
      return new Response(JSON.stringify({
        success: true,
        shouldIntervene: false,
        interventionType: 'none',
        reason: 'No active rules match this user/mode/time',
      }), { headers: { 'Content-Type': 'application/json' } });
    }

    // Sort by scope hierarchy then priority (school > employer > parent > self)
    const scopePriority: Record<string, number> = { school: 4, employer: 3, parent: 2, self: 1 };
    applicable.sort((a: any, b: any) => {
      const scopeDiff = (scopePriority[b.scope] ?? 0) - (scopePriority[a.scope] ?? 0);
      return scopeDiff !== 0 ? scopeDiff : (b.priority ?? 0) - (a.priority ?? 0);
    });

    const topRule = applicable[0];

    // Determine intervention type — auto_lock is opt-in and restricted above 50 km/h (Rule 7)
    let interventionType = 'none';
    const autoLockBlocked = topRule.auto_lock_enabled && speedKmh >= 50;

    if (topRule.auto_lock_enabled && speedKmh < 50) interventionType = 'auto_lock';
    else if (topRule.overlay_enabled)                interventionType = 'overlay';
    else if (topRule.warning_sound_enabled)          interventionType = 'warning_sound';
    else if (topRule.vibration_enabled)              interventionType = 'vibration';

    const shouldIntervene = interventionType !== 'none';

    // Log the intervention event regardless of whether we fired (for audit trail)
    await base44.entities.InterventionEvent.create({
      intervention_rule_id: topRule.id,
      user_id:              userId,
      movement_session_id:  movementSessionId ?? null,
      screen_event_id:      screenEventId     ?? null,
      intervention_type:    interventionType,
      fired_at:             new Date().toISOString(),
    });

    return new Response(JSON.stringify({
      success: true,
      shouldIntervene,
      interventionType,
      ruleId:          topRule.id,
      scope:           topRule.scope,
      speedKmh,
      autoLockBlocked,
      rulesEvaluated:  applicable.length,
    }), { headers: { 'Content-Type': 'application/json' } });

  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
