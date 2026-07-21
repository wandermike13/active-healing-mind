// Life Dog — Leaderboard Processor
// Computes and updates leaderboard rankings for a given scope and period

import { base44 } from "@base44/sdk";

export default async function handler(req: Request) {
  const { scope, scopeId, period } = await req.json();

  // Fetch all rewards for the period
  const now = new Date();
  const cutoff = new Date();
  if (period === "daily") cutoff.setDate(now.getDate() - 1);
  else if (period === "weekly") cutoff.setDate(now.getDate() - 7);
  else if (period === "monthly") cutoff.setMonth(now.getMonth() - 1);

  // Get relevant sessions
  const allSessions = await base44.entities.MovementSession.filter({ is_complete: true });
  const periodSessions = allSessions.filter(
    (s: any) => new Date(s.start_time) >= cutoff && s.mode !== "passenger"
  );

  // Aggregate points per user
  const userPoints: Record<string, { points: number; screenFreeKm: number }> = {};
  for (const session of periodSessions) {
    if (!userPoints[session.user_id]) userPoints[session.user_id] = { points: 0, screenFreeKm: 0 };
    userPoints[session.user_id].points += session.points_earned ?? 0;
    userPoints[session.user_id].screenFreeKm +=
      ((session.screen_off_seconds ?? 0) / (session.duration_seconds ?? 1)) *
      ((session.distance_meters ?? 0) / 1000);
  }

  // Sort and rank
  const ranked = Object.entries(userPoints)
    .sort((a, b) => b[1].points - a[1].points)
    .map(([userId, data], index) => ({
      userId,
      rank: index + 1,
      points: Math.round(data.points),
      screenFreeKm: Math.round(data.screenFreeKm * 10) / 10,
    }));

  // Upsert leaderboard entries
  for (const entry of ranked) {
    await base44.entities.LeaderboardEntry.create({
      user_id: entry.userId,
      period,
      scope,
      scope_id: scopeId ?? "global",
      rank: entry.rank,
      points: entry.points,
      screen_free_km: entry.screenFreeKm,
      updated_at: now.toISOString(),
    });
  }

  return Response.json({ scope, period, totalUsers: ranked.length, topThree: ranked.slice(0, 3) });
}
