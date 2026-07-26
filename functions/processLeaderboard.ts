// Life Dog — Leaderboard Processor
// Computes and updates leaderboard rankings for a given scope and period

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req: Request) => {
  const base44 = createClientFromRequest(req);
  let body: any = {};
  try { body = await req.json(); } catch {}

  const { scope, scopeId, period } = body;

  if (!scope || !period) {
    return new Response(JSON.stringify({ success: false, error: 'scope and period are required' }), {
      status: 400, headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    // Fetch all complete sessions
    const now = new Date();
    const cutoff = new Date();
    if (period === "daily") cutoff.setDate(now.getDate() - 1);
    else if (period === "weekly") cutoff.setDate(now.getDate() - 7);
    else if (period === "monthly") cutoff.setMonth(now.getMonth() - 1);
    // all_time: no cutoff

    const allSessions: any[] = await base44.entities.MovementSession.filter({ is_complete: true });
    const periodSessions = allSessions.filter(
      (s: any) => period === 'all_time' || (new Date(s.start_time) >= cutoff && s.mode !== 'passenger')
    );

    // Aggregate points per user
    const userPoints: Record<string, { points: number; screenFreeKm: number; displayName: string }> = {};

    // Also fetch leaderboard entries for display names
    const allEntries: any[] = await base44.entities.LeaderboardEntry.filter({ scope, period });
    for (const entry of allEntries) {
      if (entry.user_id && entry.display_name) {
        userPoints[entry.user_id] = { points: 0, screenFreeKm: 0, displayName: entry.display_name };
      }
    }

    for (const session of periodSessions) {
      if (!userPoints[session.user_id]) {
        userPoints[session.user_id] = { points: 0, screenFreeKm: 0, displayName: '' };
      }
      userPoints[session.user_id].points += session.points_earned ?? 0;
      userPoints[session.user_id].screenFreeKm +=
        ((session.screen_off_seconds ?? 0) / (session.duration_seconds ?? 1)) *
        ((session.distance_meters ?? 0) / 1000);
    }

    // Sort and rank
    const ranked = Object.entries(userPoints)
      .sort((a, b) => b[1].points - a[1].points)
      .map(([userId, data], index) => ({
        user_id: userId,
        display_name: data.displayName || '',
        rank: index + 1,
        points: Math.round(data.points),
        screen_free_km: Math.round(data.screenFreeKm * 10) / 10,
      }));

    // Return the ranked list directly (client renders it)
    return new Response(JSON.stringify({
      success: true,
      scope,
      period,
      totalUsers: ranked.length,
      data: ranked,
    }), { headers: { 'Content-Type': 'application/json' } });

  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500, headers: { 'Content-Type': 'application/json' },
    });
  }
});
