import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

/**
 * getWeeklyStats
 * Returns a weekly stats digest for a single user.
 * Called by the Sunday automation to build the weekly email.
 *
 * Request body:
 *   user_id: string  (required)
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { user_id } = await req.json();

    if (!user_id) {
      return Response.json({ error: "user_id is required" }, { status: 400 });
    }

    // ── Date range: last 7 days ────────────────────────────────────────────
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const todayStr   = today.toISOString().split("T")[0];
    const weekAgoStr = weekAgo.toISOString().split("T")[0];

    // ── Fetch data ────────────────────────────────────────────────────────
    const allSessions  = await base44.entities.Session.filter({ user_id });
    const allPainLogs  = await base44.entities.PainTracking.filter({ user_id });

    const weekSessions = allSessions
      .filter((s: any) => s.session_date >= weekAgoStr && s.completed)
      .sort((a: any, b: any) => a.session_date.localeCompare(b.session_date));

    const weekPainLogs = allPainLogs
      .filter((l: any) => l.log_date >= weekAgoStr)
      .sort((a: any, b: any) => a.log_date.localeCompare(b.log_date));

    // ── This week metrics ─────────────────────────────────────────────────
    const sessionsThisWeek = weekSessions.length;

    const avgPainBefore = sessionsThisWeek > 0
      ? Math.round(weekSessions.reduce((s: number, sess: any) =>
          s + (sess.pain_before || 0), 0) / sessionsThisWeek * 10) / 10 : null;

    const avgPainAfter = sessionsThisWeek > 0
      ? Math.round(weekSessions.reduce((s: number, sess: any) =>
          s + (sess.pain_after || 0), 0) / sessionsThisWeek * 10) / 10 : null;

    const avgImprovement = avgPainBefore !== null && avgPainAfter !== null
      ? Math.round((avgPainBefore - avgPainAfter) * 10) / 10 : null;

    // Best session this week
    const bestThisWeek = weekSessions.length > 0
      ? weekSessions.reduce((best: any, s: any) =>
          ((s.pain_before - s.pain_after) > (best.pain_before - best.pain_after)) ? s : best)
      : null;

    // Most used beat this week
    const beatCounts: Record<string, number> = {};
    weekSessions.forEach((s: any) => {
      if (s.binaural_beat_used)
        beatCounts[s.binaural_beat_used] = (beatCounts[s.binaural_beat_used] || 0) + 1;
    });
    const topBeatThisWeek = Object.keys(beatCounts).length > 0
      ? Object.entries(beatCounts).sort((a, b) => b[1] - a[1])[0][0] : null;

    // ── Streak (all time) ─────────────────────────────────────────────────
    let streak = 0;
    const completedAll = allSessions
      .filter((s: any) => s.completed && s.session_date)
      .map((s: any) => s.session_date);
    const uniqueDates = [...new Set(completedAll)].sort().reverse();
    let checkDate = todayStr;
    for (const d of uniqueDates) {
      if (d === checkDate) {
        streak++;
        const prev = new Date(checkDate);
        prev.setDate(prev.getDate() - 1);
        checkDate = prev.toISOString().split("T")[0];
      } else break;
    }

    // ── All-time totals ───────────────────────────────────────────────────
    const totalCompleted = allSessions.filter((s: any) => s.completed).length;
    const allTimeBestImprovement = allSessions.length > 0
      ? Math.max(...allSessions.map((s: any) => (s.pain_before || 0) - (s.pain_after || 0)))
      : 0;

    // Latest pain reading
    const latestPainLog = allPainLogs.length > 0
      ? allPainLogs.sort((a: any, b: any) => b.log_date.localeCompare(a.log_date))[0]
      : null;

    // ── Motivational message ──────────────────────────────────────────────
    let message = "";
    if (sessionsThisWeek === 0) {
      message = "No sessions this week — even one session makes a difference. You've got this.";
    } else if (sessionsThisWeek >= 5) {
      message = `Amazing week — ${sessionsThisWeek} sessions! Your consistency is your superpower.`;
    } else if (avgImprovement && avgImprovement >= 2) {
      message = `Great progress — you averaged ${avgImprovement} points of pain relief per session this week.`;
    } else if (streak >= 7) {
      message = `${streak}-day streak! That kind of consistency produces real, lasting results.`;
    } else {
      message = `${sessionsThisWeek} session${sessionsThisWeek !== 1 ? 's' : ''} this week — keep building that habit.`;
    }

    // ── Response ──────────────────────────────────────────────────────────
    return Response.json({
      success: true,
      period: { from: weekAgoStr, to: todayStr },
      thisWeek: {
        sessions:         sessionsThisWeek,
        avgPainBefore,
        avgPainAfter,
        avgImprovement,
        topBeat:          topBeatThisWeek,
        bestImprovement:  bestThisWeek
          ? (bestThisWeek.pain_before - bestThisWeek.pain_after) : null,
        bestSessionDate:  bestThisWeek?.session_date ?? null
      },
      allTime: {
        totalSessions:    totalCompleted,
        currentStreak:    streak,
        bestImprovement:  allTimeBestImprovement,
        latestPainLevel:  latestPainLog?.pain_level ?? null
      },
      motivationalMessage: message,
      sessionList: weekSessions.map((s: any) => ({
        date:         s.session_date,
        painBefore:   s.pain_before,
        painAfter:    s.pain_after,
        improvement:  (s.pain_before || 0) - (s.pain_after || 0),
        beat:         s.binaural_beat_used
      }))
    });

  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
});
