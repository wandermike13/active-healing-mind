import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Points rates per minute of screen-off time
const RATES: Record<string, number> = {
  walking:    1.0,
  jogging:    1.5,
  cycling:    2.0,
  driving:    3.0,
  passenger:  0.0,
  vehicle:    0.0,
  stationary: 0.0,
};

Deno.serve(async (req: Request) => {
  const base44 = createClientFromRequest(req);
  let body: any = {};
  try { body = await req.json(); } catch {}

  const {
    movementSessionId, userId, endTime,
    screenOnSeconds, screenOffSeconds,
    distanceMeters, avgSpeedKmh, maxSpeedKmh,
    mode, isDriverConfirmed,
  } = body;

  if (!movementSessionId || !userId || !endTime) {
    return new Response(JSON.stringify({
      success: false, error: 'Missing required fields: movementSessionId, userId, endTime',
    }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  try {
    // 1) Fetch and verify the session
    const sessions: any[] = await base44.entities.MovementSession.filter({ id: movementSessionId });

    if (!sessions || sessions.length === 0) {
      return new Response(JSON.stringify({ success: false, error: 'MovementSession not found' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const session = sessions[0];

    if (session.user_id !== userId) {
      return new Response(JSON.stringify({ success: false, error: 'Session does not belong to this user' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    if (session.is_complete === true) {
      return new Response(JSON.stringify({ success: false, error: 'Session is already complete' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    // 2) Calculate duration
    const startMs = new Date(session.start_time || session.created_date).getTime();
    const endMs   = new Date(endTime).getTime();
    const durationSeconds = Math.max(0, Math.round((endMs - startMs) / 1000));

    // 3) Risk score = screen-on % of total duration, capped at 100
    const onSecs  = screenOnSeconds  ?? 0;
    const offSecs = screenOffSeconds ?? 0;
    const riskScore = durationSeconds > 0
      ? Math.min(100, Math.round((onSecs / durationSeconds) * 100))
      : 0;

    // 4) Points calculation (inline — Rule 1: passengers = 0)
    let effectiveMode = mode || session.mode || 'stationary';
    let isEligible = true;

    if (effectiveMode === 'passenger') {
      isEligible = false;
    } else if (effectiveMode === 'vehicle' || effectiveMode === 'driving') {
      effectiveMode = isDriverConfirmed === true ? 'driving' : 'passenger';
      isEligible = isDriverConfirmed === true;
    }

    let pointsAwarded = 0;
    let multiplier = 1.0;
    let streakType = 'none';

    if (isEligible && offSecs > 0) {
      const ratePerSec = (RATES[effectiveMode] ?? 0) / 60;
      const basePoints = offSecs * ratePerSec;

      // Streak check via distinct reward days
      const now = new Date();
      const allRewards: any[] = await base44.entities.Reward.filter({ user_id: userId });

      const daysWithReward = (since: Date) => {
        const days = new Set<string>();
        for (const r of allRewards) {
          const d = r.awarded_at || r.created_date;
          if (d && new Date(d) >= since) days.add(new Date(d).toISOString().slice(0, 10));
        }
        return days.size;
      };

      const days30 = daysWithReward(new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000));
      const days7  = daysWithReward(new Date(now.getTime() -  7 * 24 * 60 * 60 * 1000));

      if (days30 >= 29)     { streakType = '30-day'; multiplier = 2.0; }
      else if (days7 >= 6)  { streakType = '7-day';  multiplier = 1.5; }

      pointsAwarded = Math.round(basePoints * multiplier * 100) / 100;

      // Create Reward record
      await base44.entities.Reward.create({
        user_id:      userId,
        reward_type:  'points',
        points_value: pointsAwarded,
        badge_name:   pointsAwarded >= 50 ? 'Super Mover' : 'Daily Mover',
        streak_count: Math.max(days30, days7),
        streak_type:  streakType,
        awarded_at:   now.toISOString(),
      });
    }

    // 5) Update MovementSession to complete
    await base44.entities.MovementSession.update(movementSessionId, {
      end_time:           endTime,
      duration_seconds:   durationSeconds,
      screen_on_seconds:  onSecs,
      screen_off_seconds: offSecs,
      distance_meters:    distanceMeters  ?? session.distance_meters  ?? 0,
      avg_speed_kmh:      avgSpeedKmh     ?? session.avg_speed_kmh     ?? 0,
      max_speed_kmh:      maxSpeedKmh     ?? session.max_speed_kmh     ?? 0,
      points_earned:      pointsAwarded,
      risk_score:         riskScore,
      mode:               effectiveMode,
      is_complete:        true,
    });

    return new Response(JSON.stringify({
      success: true,
      sessionId:       movementSessionId,
      durationSeconds,
      riskScore,
      pointsAwarded,
      multiplier,
      streakType,
    }), { headers: { 'Content-Type': 'application/json' } });

  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
