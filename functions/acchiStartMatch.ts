import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const args = await req.json();

    // Parse format to total rounds
    const roundMap: Record<string, number> = {
      best_of_3: 3,
      best_of_5: 5,
      best_of_7: 7,
    };

    // Create match record
    const matchRecord = await base44.entities.AcchiMatch.create({
      player1_id: args.player1_id,
      player1_display_name: args.player1_name,
      player2_id: args.player2_id,
      player2_display_name: args.player2_name,
      mode: args.mode,
      difficulty: args.difficulty || 'medium',
      format: args.format,
      total_rounds: roundMap[args.format],
      player1_score: 0,
      player2_score: 0,
      is_ranked: args.is_ranked || false,
      started_at: new Date().toISOString(),
      status: 'in_progress',
      average_reaction_time_ms: 0,
      fastest_reaction_ms: 999999,
    });

    return new Response(JSON.stringify({
      match_id: matchRecord.id,
      created_at: matchRecord.created_date,
      total_rounds: roundMap[args.format],
    }), { status: 200 });
  } catch (error) {
    console.error('acchiStartMatch error:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
});
