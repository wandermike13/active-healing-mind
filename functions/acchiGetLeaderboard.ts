import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const args = await req.json();

    const limit = Math.min(args.limit || 50, 100);
    const sort_by = args.sort_by || 'wins';

    // Fetch leaderboard entries
    const entries = await base44.entities.AcchiLeaderboard.list();

    // Filter by leaderboard type
    let filtered = entries.filter((entry: any) => entry.data.leaderboard_type === args.leaderboard_type);

    // Sort by requested field
    filtered = filtered.sort((a: any, b: any) => {
      if (sort_by === 'wins') {
        return (b.data.total_wins || 0) - (a.data.total_wins || 0);
      } else if (sort_by === 'elo') {
        return (b.data.elo_rating || 0) - (a.data.elo_rating || 0);
      } else if (sort_by === 'reaction_time') {
        return (a.data.best_reaction_time_ms || 999999) - (b.data.best_reaction_time_ms || 999999);
      }
      return 0;
    });

    // Add rank numbers
    const ranked_entries = filtered.slice(0, limit).map((entry: any, idx: number) => ({
      rank: idx + 1,
      ...entry,
    }));

    return new Response(JSON.stringify({
      entries: ranked_entries,
      total_count: filtered.length,
      updated_at: new Date().toISOString(),
      leaderboard_type: args.leaderboard_type,
    }), { status: 200 });
  } catch (error) {
    console.error('acchiGetLeaderboard error:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
});
