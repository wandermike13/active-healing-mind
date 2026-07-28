import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const args = await req.json();

    // Determine round result
    let round_result: 'pointer_win' | 'guesser_win' | 'timeout' | 'invalid';
    
    if (!args.is_valid) {
      round_result = 'invalid';
    } else if (args.reaction_time_ms > 500) {
      round_result = 'pointer_win'; // Timeout
    } else if (args.pointer_direction === args.guesser_direction) {
      round_result = 'pointer_win';
    } else {
      round_result = 'guesser_win';
    }

    // Calculate reaction time bonus multiplier
    let reaction_time_bonus_multiplier = 1.0;
    if (args.reaction_time_ms < 150) {
      reaction_time_bonus_multiplier = 2.0;
    } else if (args.reaction_time_ms < 250) {
      reaction_time_bonus_multiplier = 1.5;
    } else if (args.reaction_time_ms < 400) {
      reaction_time_bonus_multiplier = 1.2;
    }

    // Calculate base points (10 per round win)
    const base_points = 10;
    let pointer_points = 0;
    let guesser_points = 0;

    if (round_result === 'pointer_win') {
      pointer_points = Math.round(base_points * reaction_time_bonus_multiplier);
    } else if (round_result === 'guesser_win') {
      guesser_points = Math.round(base_points * reaction_time_bonus_multiplier);
    }

    // Create round record
    const roundRecord = await base44.entities.AcchiRound.create({
      match_id: args.match_id,
      round_number: args.round_number,
      pointer_id: args.pointer_id,
      guesser_id: args.guesser_id,
      pointer_direction: args.pointer_direction,
      guesser_direction: args.guesser_direction,
      round_result,
      reaction_time_ms: args.reaction_time_ms,
      reaction_time_bonus_multiplier,
      pointer_points,
      guesser_points,
      streak_bonus_points: 0,
      completed_at: new Date().toISOString(),
    });

    // Update match scores
    const match = await base44.entities.AcchiMatch.get(args.match_id);
    const updated_match = await base44.entities.AcchiMatch.update(args.match_id, {
      player1_score: round_result === 'pointer_win' && args.pointer_id === match.data.player1_id 
        ? (match.data.player1_score || 0) + pointer_points
        : round_result === 'guesser_win' && args.guesser_id === match.data.player1_id 
        ? (match.data.player1_score || 0) + guesser_points
        : (match.data.player1_score || 0),
      player2_score: round_result === 'pointer_win' && args.pointer_id === match.data.player2_id 
        ? (match.data.player2_score || 0) + pointer_points
        : round_result === 'guesser_win' && args.guesser_id === match.data.player2_id 
        ? (match.data.player2_score || 0) + guesser_points
        : (match.data.player2_score || 0),
    });

    return new Response(JSON.stringify({
      round_id: roundRecord.id,
      result: round_result,
      pointer_points,
      guesser_points,
      match_scores: {
        player1: updated_match.data.player1_score,
        player2: updated_match.data.player2_score,
      },
      reaction_time_ms: args.reaction_time_ms,
      bonus_multiplier: reaction_time_bonus_multiplier,
    }), { status: 200 });
  } catch (error) {
    console.error('acchiRecordRound error:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
});
