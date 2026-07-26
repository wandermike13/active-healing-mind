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

/**
 * FIX 4: Counts CONSECUTIVE days with rewards ending today (or yesterday,
 * since today's reward is being created now). A "streak" means days in a row,
 * not just any N days within a window.
 */
function getConsecutiveStreak(allRewards: any[]): number {
  const days = new Set<string>();
  for (const r of allRewards) {
    const d = r.awarded_at || r.created_date;
    if (d) days.add(new Date(d).toISOString().slice(0, 10));
  }

  let streak = 0;
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  // If today doesn't have a reward yet (we're creating it now), start from yesterday
  let cursor = new Date(today);
  if (!days.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  // Walk backwards counting consecutive days
  while (true) {
    const dayStr = cursor.toISOString().slice(0, 10);
    if (days.has(dayStr)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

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
    // FIX 2: isDriverConfirmed is now sent from the client; was always undefined before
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

  // FIX 4: Streak check — now counts CONSECUTIVE days, not total days in a window
  const allRewards: any[] = await base44.entities.Reward.filter({ user_id: userId });
  const streak = getConsecutiveStreak(allRewards);

  let streakType = 'none';
  let multiplier = 1.0;

  if (streak >= 30) { streakType = '30-day'; multiplier = 2.0; }
  else if (streak >= 7) { streakType = '7-day'; multiplier = 1.5; }

  const pointsAwarded = Math.round(basePoints * multiplier * 100) / 100;

  // Create Reward record
  const newReward = await base44.entities.Reward.create({
    user_id:       userId,
    reward_type:   'points',
    points_value:  pointsAwarded,
    badge_name:    pointsAwarded >= 50 ? 'Super Mover' : 'Daily Mover',
    streak_count:  streak,
    streak_type:   streakType,
    awarded_at:    new Date().toISOString(),
  });

  return new Response(JSON.stringify({
    success: true,
    pointsAwarded,
    multiplier,
    streakType,
    streakDays: streak,
    rewardId: newReward.id,
  }), { headers: { 'Content-Type': 'application/json' } });
});
