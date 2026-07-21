import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req: Request) => {
  const base44 = createClientFromRequest(req);

  let body: any = {};
  try { body = await req.json(); } catch {}

  const periodDays: number = body.periodDays ?? 7;

  try {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - periodDays);

    // Paginate in batches of 500 — avoids unbounded memory while staying reliable
    let allSessions: any[] = [];
    let skip = 0;
    const limit = 500;
    while (true) {
      const batch = await base44.asServiceRole.entities.MovementSession.list({ limit, skip });
      if (!batch || batch.length === 0) break;
      allSessions = allSessions.concat(batch);
      if (batch.length < limit) break;
      skip += limit;
    }

    // Filter in JS — handles both 'Z' and no-suffix date strings
    const recent = allSessions.filter((s: any) => {
      const raw = s.start_time ?? s.data?.start_time;
      return raw && new Date(raw) >= cutoff;
    });

    const userMap: Record<string, any> = {};
    for (const s of recent) {
      const uid = s.user_id ?? s.data?.user_id;
      if (!uid) continue;
      if (!userMap[uid]) {
        userMap[uid] = { userId: uid, totalSecs: 0, screenOffSecs: 0, screenOnSecs: 0, points: 0, distanceM: 0, sessions: 0 };
      }
      const u = userMap[uid];
      u.totalSecs     += s.duration_seconds   ?? s.data?.duration_seconds   ?? 0;
      u.screenOffSecs += s.screen_off_seconds ?? s.data?.screen_off_seconds ?? 0;
      u.screenOnSecs  += s.screen_on_seconds  ?? s.data?.screen_on_seconds  ?? 0;
      u.points        += s.points_earned      ?? s.data?.points_earned      ?? 0;
      u.distanceM     += s.distance_meters    ?? s.data?.distance_meters    ?? 0;
      u.sessions++;
    }

    const users = Object.values(userMap).map((u: any) => ({
      ...u,
      safetyScore: u.totalSecs > 0 ? Math.round((u.screenOffSecs / u.totalSecs) * 100) : 0,
      screenFreeKm: Math.round(u.distanceM / 100) / 10,
    }));

    const fleetScore = users.length > 0
      ? Math.round(users.reduce((a: number, u: any) => a + u.safetyScore, 0) / users.length)
      : 0;

    const highRisk = users.filter((u: any) => u.safetyScore < 60);

    return new Response(JSON.stringify({
      success: true,
      periodDays,
      generatedAt: new Date().toISOString(),
      fleetSafetyScore: fleetScore,
      totalUsers: users.length,
      totalScreenFreeKm: Math.round(users.reduce((a: number, u: any) => a + u.screenFreeKm, 0) * 10) / 10,
      highRiskUsers: highRisk.sort((a: any, b: any) => a.safetyScore - b.safetyScore),
      userBreakdown: users.sort((a: any, b: any) => b.safetyScore - a.safetyScore),
    }), { headers: { 'Content-Type': 'application/json' } });

  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
