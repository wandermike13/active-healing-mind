// Life Dog — Achievement Evaluator
// Checks a user's stats against the achievement catalog and unlocks new achievements

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req: Request) => {
  const base44 = createClientFromRequest(req);
  let body: any = {};
  try { body = await req.json(); } catch {}

  const { userId, totalScreenFreeMinutes, totalScreenFreeKm, streakDays, challengeWins, zeroScreenDays } = body;

  if (!userId) {
    return new Response(JSON.stringify({ error: 'userId is required' }), {
      status: 400, headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const catalog: any[] = await base44.entities.AchievementCatalog.filter({ is_active: true });
    const existing: any[] = await base44.entities.Achievement.filter({ user_id: userId });
    const unlockedKeys = existing.map((a: any) => a.achievement_type);

    const newlyUnlocked: any[] = [];

    for (const item of catalog) {
      if (unlockedKeys.includes(item.achievement_key)) continue;

      let met = false;
      if (item.threshold_type === "screen_free_minutes" && totalScreenFreeMinutes >= item.threshold_value) met = true;
      else if (item.threshold_type === "screen_free_km" && totalScreenFreeKm >= item.threshold_value) met = true;
      else if (item.threshold_type === "streak_days" && streakDays >= item.threshold_value) met = true;
      else if (item.threshold_type === "challenge_wins" && challengeWins >= item.threshold_value) met = true;
      else if (item.threshold_type === "zero_screen_days" && zeroScreenDays >= item.threshold_value) met = true;

      if (met) {
        const achievement = await base44.entities.Achievement.create({
          user_id: userId,
          achievement_type: item.achievement_key,
          name: item.name,
          description: item.description,
          icon: item.icon,
          threshold_met: item.threshold_value,
          unlocked_at: new Date().toISOString(),
        });

        // Award achievement points
        await base44.entities.Reward.create({
          user_id: userId,
          reward_type: "badge",
          points_value: item.points_awarded,
          badge_name: item.name,
          awarded_at: new Date().toISOString(),
        });

        newlyUnlocked.push({
          achievementId: achievement.id,
          name: item.name,
          icon: item.icon,
          pointsAwarded: item.points_awarded,
        });
      }
    }

    return new Response(JSON.stringify({
      success: true,
      newlyUnlocked,
      totalNewAchievements: newlyUnlocked.length,
    }), { headers: { 'Content-Type': 'application/json' } });

  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500, headers: { 'Content-Type': 'application/json' },
    });
  }
});
