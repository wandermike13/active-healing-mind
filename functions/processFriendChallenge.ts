// Life Dog — Friend Challenge Processor
// Creates challenges, tracks progress, and declares winners

import { base44 } from "@base44/sdk";

export default async function handler(req: Request) {
  const { action, challengerId, challengedUserIds, challengeType, durationDays, challengeId } = await req.json();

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

    return Response.json({ created: true, challengeId: challenge.id, endsAt: end.toISOString() });
  }

  if (action === "complete") {
    const challenges = await base44.entities.FriendChallenge.filter({ id: challengeId });
    const challenge = challenges[0];
    if (!challenge) return Response.json({ error: "Challenge not found." }, { status: 404 });

    const scores = challenge.participant_scores ?? {};
    const winner = Object.entries(scores).sort((a: any, b: any) => b[1] - a[1])[0];

    await base44.entities.FriendChallenge.update(challengeId, {
      status: "completed",
      winner_id: winner?.[0],
    });

    // Award challenge bonus to winner
    if (winner) {
      await base44.entities.Reward.create({
        user_id: winner[0],
        reward_type: "points",
        points_value: 500,
        badge_name: "Challenge Winner",
        awarded_at: new Date().toISOString(),
      });
    }

    return Response.json({ completed: true, winnerId: winner?.[0] });
  }

  return Response.json({ error: "Unknown action." }, { status: 400 });
}
