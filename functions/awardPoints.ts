import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Points rates per minute of screen-off time
const RATES: Record<string, number> = {
  walking:   1.0,
  jogging:   1.5,
  cycling:   2.0,
  driving:   3.0,
  passenger: 0.0,
  vehicle:   0.0,
  stationary: 0.0,
};

Deno.serve(async (req: Request) => {
  const base44 = createClientFromRequest(req);
  let body: any = {};
  try { body = await req.json(); } catch {}

  const { userId, movementSessionId, mode, screenOffSeconds, isDriverConfirmed } = body;

  if (!userId) {
    return new Response(JSON.stringify({ success: false, error: 'Missing userId' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  // Determine effective mode — Rule 1: passengers never earn points
  let effectiveMode = mode || 'stationary';
  let isEligible = true;

  if (effectiveMode === 'passenger') {
    isEligible = false;
  } else if (effectiveMode === 'vehicle' || effectiveMode === 'driving') {
    effectiveMode = isDriverConfirmed === true ? 'driving' : 'passenger';
    isEligible = isDriverConfirmed === true;
  }

  if (!isEligible || !screenOffSeconds || screenOffSeconds <= 0) {
    return new Response(JSON.stringify({
      success: true,
      pointsAwarded: 0,
      multiplier: 1.0,
      streakType: 'none',
      rewardId: null,
      reason: isEligible ? 'No screen-off time' : 'Passenger mode — no points awarded',
    }), { headers: { 'Content-Type': 'application/json' } });
  }

  // Base points
  const ratePerSec = (RATES[effectiveMode] ?? 0) / 60;
  const basePoints = screenOffSeconds * ratePerSec;

  // Streak check — count distinct days with rewards in last 30 days
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo  = new Date(now.getTime() -  7 * 24 * 60 * 60 * 1000);

  const allRewards: any[] = await base44.entities.Reward.filter({ user_id: userId });

  const daysWithReward = (since: Date) => {
    const days = new Set<string>();
    for (const r of allRewards) {
      const d = r.awarded_at || r.created_date;
      if (d && new Date(d) >= since) days.add(new Date(d).toISOString().slice(0, 10));
    }
    return days.size;
  };

  let streakType = 'none';
  let multiplier = 1.0;

  const days30 = daysWithReward(thirtyDaysAgo);
  const days7  = daysWithReward(sevenDaysAgo);

  if (days30 >= 29) { streakType = '30-day'; multiplier = 2.0; }
  else if (days7 >= 6) { streakType = '7-day'; multiplier = 1.5; }

  const pointsAwarded = Math.round(basePoints * multiplier * 100) / 100;

  // Create Reward record
  const newReward = await base44.entities.Reward.create({
    user_id:       userId,
    reward_type:   'points',
    points_value:  pointsAwarded,
    badge_name:    pointsAwarded >= 50 ? 'Super Mover' : 'Daily Mover',
    streak_count:  Math.max(days30, days7),
    streak_type:   streakType,
    awarded_at:    now.toISOString(),
  });

  return new Response(JSON.stringify({
    success: true,
    pointsAwarded,
    multiplier,
    streakType,
    rewardId: newReward.id,
  }), { headers: { 'Content-Type': 'application/json' } });
});
