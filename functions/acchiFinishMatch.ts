import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const args = await req.json();

    // Fetch match and all rounds
    const match = await base44.entities.AcchiMatch.get(args.match_id);
    const rounds = await base44.entities.AcchiRound.list();

    // Filter rounds for this match
    const match_rounds = rounds.filter((r: any) => r.data.match_id === args.match_id);

    // Calculate stats
    const avg_reaction = match_rounds.length > 0
      ? match_rounds.reduce((sum: number, r: any) => sum + (r.data.reaction_time_ms || 0), 0) / match_rounds.length
      : 0;
    
    const fastest_reaction = match_rounds.length > 0
      ? Math.min(...match_rounds.map((r: any) => r.data.reaction_time_ms || 999999))
      : 999999;

    // Update match to completed
    const completed_match = await base44.entities.AcchiMatch.update(args.match_id, {
      winner_id: args.winner_id,
      status: 'completed',
      completed_at: new Date().toISOString(),
      duration_seconds: Math.floor(
        (new Date().getTime() - new Date(match.data.started_at).getTime()) / 1000
      ),
      average_reaction_time_ms: Math.round(avg_reaction),
      fastest_reaction_ms: fastest_reaction,
    });

    // Update player stats
    const player1 = await base44.entities.AcchiPlayer.get(match.data.player1_id);
    const player2 = await base44.entities.AcchiPlayer.get(match.data.player2_id);

    const is_player1_winner = args.winner_id === match.data.player1_id;

    // Update player 1 stats
    await base44.entities.AcchiPlayer.update(match.data.player1_id, {
      total_matches: (player1.data.total_matches || 0) + 1,
      total_wins: is_player1_winner ? (player1.data.total_wins || 0) + 1 : player1.data.total_wins || 0,
      total_losses: !is_player1_winner ? (player1.data.total_losses || 0) + 1 : player1.data.total_losses || 0,
      win_rate_percent: ((is_player1_winner ? (player1.data.total_wins || 0) + 1 : player1.data.total_wins || 0) / ((player1.data.total_matches || 0) + 1) * 100),
      best_reaction_time_ms: fastest_reaction < (player1.data.best_reaction_time_ms || 999999) ? fastest_reaction : player1.data.best_reaction_time_ms,
      current_win_streak: is_player1_winner ? (player1.data.current_win_streak || 0) + 1 : 0,
      best_win_streak: Math.max(
        is_player1_winner ? (player1.data.current_win_streak || 0) + 1 : 0,
        player1.data.best_win_streak || 0
      ),
      last_played: new Date().toISOString(),
    });

    // Update player 2 stats
    await base44.entities.AcchiPlayer.update(match.data.player2_id, {
      total_matches: (player2.data.total_matches || 0) + 1,
      total_wins: !is_player1_winner ? (player2.data.total_wins || 0) + 1 : player2.data.total_wins || 0,
      total_losses: is_player1_winner ? (player2.data.total_losses || 0) + 1 : player2.data.total_losses || 0,
      win_rate_percent: ((!is_player1_winner ? (player2.data.total_wins || 0) + 1 : player2.data.total_wins || 0) / ((player2.data.total_matches || 0) + 1) * 100),
      best_reaction_time_ms: fastest_reaction < (player2.data.best_reaction_time_ms || 999999) ? fastest_reaction : player2.data.best_reaction_time_ms,
      current_win_streak: !is_player1_winner ? (player2.data.current_win_streak || 0) + 1 : 0,
      best_win_streak: Math.max(
        !is_player1_winner ? (player2.data.current_win_streak || 0) + 1 : 0,
        player2.data.best_win_streak || 0
      ),
      last_played: new Date().toISOString(),
    });

    return new Response(JSON.stringify({
      match_id: completed_match.id,
      winner_id: args.winner_id,
      final_scores: {
        player1: completed_match.data.player1_score,
        player2: completed_match.data.player2_score,
      },
      average_reaction_time_ms: Math.round(avg_reaction),
      fastest_reaction_ms,
      elo_changes: { player1: 0, player2: 0 },
      achievements_unlocked: [],
    }), { status: 200 });
  } catch (error) {
    console.error('acchiFinishMatch error:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
});
