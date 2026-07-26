// Life Dog — Friend Challenge Processor
// Creates challenges, tracks progress, and declares winners

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req: Request) => {
  const base44 = createClientFromRequest(req);
  let body: any = {};
  try { body = await req.json(); } catch {}

  const { action, challengerId, challengedUserIds, challengeType, durationDays, challengeId } = body;

  try {
    if (action === "create") {
      const start = new Date();
      const end = new Date();
      end.setDate(start.getDate() + (durationDays ?? 7));

      const challenge = await base44.entities.FriendChallenge.create({
        challenger_id: challengerId,
        challenged_user_ids: challengedUserIds,
        challenge_type: challengeType,
        start_date: start.toISOString(),
        end_date: end.toISOString(),
        status: "pending",
        participant_scores: {},
      });

      return new Response(JSON.stringify({
        success: true,
        created: true,
        challengeId: challenge.id,
        endsAt: end.toISOString(),
      }), { headers: { 'Content-Type': 'application/json' } });
    }

    if (action === "complete") {
      const challenges: any[] = await base44.entities.FriendChallenge.filter({ id: challengeId });
      const challenge = challenges[0];
      if (!challenge) {
        return new Response(JSON.stringify({ success: false, error: 'Challenge not found.' }), {
          status: 404, headers: { 'Content-Type': 'application/json' },
        });
      }

      const scores = challenge.participant_scores ?? {};
      const winner = Object.entries(scores).sort((a: any, b: any) => b[1] - a[1])[0];

      await base44.entities.FriendChallenge.update(challengeId, {
        status: "completed",
        winner_id: winner?.[0],
      });

      // Award challenge bonus to winner (Rule: +500 pts bonus on completion)
      if (winner) {
        await base44.entities.Reward.create({
          user_id: winner[0],
          reward_type: "points",
          points_value: 500,
          badge_name: "Challenge Winner",
          awarded_at: new Date().toISOString(),
        });
      }

      return new Response(JSON.stringify({
        success: true,
        completed: true,
        winnerId: winner?.[0],
      }), { headers: { 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ success: false, error: 'Unknown action.' }), {
      status: 400, headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500, headers: { 'Content-Type': 'application/json' },
    });
  }
});
