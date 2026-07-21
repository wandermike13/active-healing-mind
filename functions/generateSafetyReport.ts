// Life Dog — Safety Report Generator
// Generates daily or weekly safety summaries for individuals or oversight accounts

import { base44 } from "@base44/sdk";

export default async function handler(req: Request) {
  const { userId, period, oversightAccountId, oversightType } = await req.json();

  const now = new Date();
  const cutoff = new Date();
  if (period === "daily") cutoff.setDate(now.getDate() - 1);
  else cutoff.setDate(now.getDate() - 7);

  // Fetch sessions for the user(s)
  let targetUserIds = [userId];

  if (oversightAccountId && oversightType) {
    // Get all monitored users under this oversight account
    const relationships = await base44.entities.OversightRelationship.filter({
      oversight_account_id: oversightAccountId,
      consent_status: "granted",
    });
    targetUserIds = relationships.map((r: any) => r.monitored_user_id);
  }

  const allSessions = await base44.entities.MovementSession.filter({ is_complete: true });
  const sessions = allSessions.filter(
    (s: any) =>
      targetUserIds.includes(s.user_id) && new Date(s.start_time) >= cutoff
  );

  // Aggregate stats
  const stats: Record<string, any> = {};
  for (const userId of targetUserIds) {
    const userSessions = sessions.filter((s: any) => s.user_id === userId);
    const totalMovementSecs = userSessions.reduce((a: number, s: any) => a + (s.duration_seconds ?? 0), 0);
    const totalScreenOnSecs = userSessions.reduce((a: number, s: any) => a + (s.screen_on_seconds ?? 0), 0);
    const totalScreenOffSecs = userSessions.reduce((a: number, s: any) => a + (s.screen_off_seconds ?? 0), 0);
    const totalPoints = userSessions.reduce((a: number, s: any) => a + (s.points_earned ?? 0), 0);
    const totalDistanceKm = userSessions.reduce((a: number, s: any) => a + (s.distance_meters ?? 0), 0) / 1000;
    const riskScore = totalMovementSecs > 0 ? Math.round((totalScreenOnSecs / totalMovementSecs) * 100) : 0;

    stats[userId] = {
      sessionCount: userSessions.length,
      totalMovementMinutes: Math.round(totalMovementSecs / 60),
      totalScreenOnMinutes: Math.round(totalScreenOnSecs / 60),
      totalScreenOffMinutes: Math.round(totalScreenOffSecs / 60),
      safetyScore: 100 - riskScore,
      totalPoints,
      totalDistanceKm: Math.round(totalDistanceKm * 10) / 10,
    };
  }

  return Response.json({ period, stats, generatedAt: now.toISOString() });
}
