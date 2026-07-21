import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

/**
 * getPainTrend
 * Returns a pain trend analysis for a user over a given period.
 * Used by the app's progress chart and weekly summary email.
 *
 * Request body:
 *   user_id: string   (required)
 *   days:    number   (optional, default 30)
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { user_id, days = 30 } = await req.json();

    if (!user_id) {
      return Response.json({ error: "user_id is required" }, { status: 400 });
    }

    // Fetch all pain logs for this user
    const allLogs = await base44.entities.PainTracking.filter({ user_id });
    const allSessions = await base44.entities.Session.filter({ user_id });

    // Date boundary
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffStr = cutoff.toISOString().split("T")[0];

    // Filter to requested period
    const logs = allLogs
      .filter((l: any) => l.log_date >= cutoffStr)
      .sort((a: any, b: any) => a.log_date.localeCompare(b.log_date));

    const sessions = allSessions
      .filter((s: any) => s.session_date >= cutoffStr && s.completed)
      .sort((a: any, b: any) => a.session_date.localeCompare(b.session_date));

    // ── Daily pain average ────────────────────────────────────────────────
    const dailyMap: Record<string, number[]> = {};
    logs.forEach((l: any) => {
      if (!dailyMap[l.log_date]) dailyMap[l.log_date] = [];
      dailyMap[l.log_date].push(l.pain_level);
    });
    const dailyAverages = Object.entries(dailyMap).map(([date, levels]) => ({
      date,
      avg: Math.round((levels.reduce((a, b) => a + b, 0) / levels.length) * 10) / 10,
      min: Math.min(...levels),
      max: Math.max(...levels)
    })).sort((a, b) => a.date.localeCompare(b.date));

    // ── Trend direction ───────────────────────────────────────────────────
    let trend: "improving" | "worsening" | "stable" | "insufficient_data" = "insufficient_data";
    if (dailyAverages.length >= 7) {
      const firstWeekAvg = dailyAverages.slice(0, 7).reduce((s, d) => s + d.avg, 0) / 7;
      const lastWeekAvg  = dailyAverages.slice(-7).reduce((s, d) => s + d.avg, 0) / 7;
      const delta = lastWeekAvg - firstWeekAvg;
      if (delta <= -0.5)       trend = "improving";
      else if (delta >= 0.5)   trend = "worsening";
      else                     trend = "stable";
    }

    // ── Session correlation ───────────────────────────────────────────────
    // Avg pain improvement per session
    const avgImprovement = sessions.length > 0
      ? Math.round(
          sessions.reduce((s: number, sess: any) =>
            s + ((sess.pain_before || 0) - (sess.pain_after || 0)), 0)
          / sessions.length * 10) / 10
      : null;

    // Best and worst session
    const bestSession = sessions.length > 0
      ? sessions.reduce((best: any, s: any) =>
          ((s.pain_before - s.pain_after) > (best.pain_before - best.pain_after)) ? s : best)
      : null;

    // ── Injury area breakdown ─────────────────────────────────────────────
    const areaMap: Record<string, number[]> = {};
    logs.forEach((l: any) => {
      if (l.injury_area) {
        if (!areaMap[l.injury_area]) areaMap[l.injury_area] = [];
        areaMap[l.injury_area].push(l.pain_level);
      }
    });
    const areaBreakdown = Object.entries(areaMap).map(([area, levels]) => ({
      area,
      avgPain: Math.round((levels.reduce((a, b) => a + b, 0) / levels.length) * 10) / 10,
      entries: levels.length
    })).sort((a, b) => b.avgPain - a.avgPain);

    // ── Weekly buckets ────────────────────────────────────────────────────
    const weeklyBuckets: { week: string; avgPain: number; sessions: number }[] = [];
    const periodDays = Math.min(days, 84); // max 12 weeks
    for (let w = 0; w < Math.ceil(periodDays / 7); w++) {
      const weekStart = new Date(cutoff);
      weekStart.setDate(weekStart.getDate() + w * 7);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      const wsStr = weekStart.toISOString().split("T")[0];
      const weStr = weekEnd.toISOString().split("T")[0];

      const weekLogs = logs.filter((l: any) => l.log_date >= wsStr && l.log_date <= weStr);
      const weekSessions = sessions.filter((s: any) => s.session_date >= wsStr && s.session_date <= weStr);

      if (weekLogs.length > 0) {
        weeklyBuckets.push({
          week: wsStr,
          avgPain: Math.round(
            weekLogs.reduce((s: number, l: any) => s + l.pain_level, 0) / weekLogs.length * 10) / 10,
          sessions: weekSessions.length
        });
      }
    }

    // ── Response ──────────────────────────────────────────────────────────
    return Response.json({
      success: true,
      period: { days, from: cutoffStr, to: new Date().toISOString().split("T")[0] },
      trend,
      summary: {
        totalLogs:         logs.length,
        totalSessions:     sessions.length,
        avgPainLevel:      dailyAverages.length > 0
          ? Math.round(dailyAverages.reduce((s, d) => s + d.avg, 0) / dailyAverages.length * 10) / 10
          : null,
        avgSessionImprovement: avgImprovement,
        bestSessionImprovement: bestSession
          ? (bestSession.pain_before - bestSession.pain_after)
          : null
      },
      dailyAverages,
      weeklyBuckets,
      areaBreakdown,
      bestSession: bestSession ? {
        date: bestSession.session_date,
        painBefore: bestSession.pain_before,
        painAfter:  bestSession.pain_after,
        improvement: bestSession.pain_before - bestSession.pain_after,
        beat: bestSession.binaural_beat_used
      } : null
    });

  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
});
