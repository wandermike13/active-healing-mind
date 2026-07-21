/**
 * Create a new game room for Two-Device Mode.
 * Generates a unique 4-character room code and stores the room in the GameRoom entity.
 *
 * POST body: { host_id: string, host_name: string }
 * Returns: { room_code: string, room_id: string }
 */
export default async function(req, res) {
    const { host_id, host_name } = req.body || {};

    if (!host_id || !host_name) {
        return res.json({ error: "host_id and host_name are required" });
    }

    // Generate 4-char room code (no ambiguous chars: I, O, 0, 1)
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let room_code = "";
    for (let i = 0; i < 4; i++) {
        room_code += chars[Math.floor(Math.random() * chars.length)];
    }

    // Check for collision (unlikely but possible)
    const existing = await base44.entities.GameRoom.list({
        filter: { room_code },
        limit: 1
    });

    if (existing && existing.length > 0) {
        // Retry with different code
        room_code = "";
        for (let i = 0; i < 4; i++) {
            room_code += chars[Math.floor(Math.random() * chars.length)];
        }
    }

    // Create the room
    const room = await base44.entities.GameRoom.create({
        room_code,
        host_id,
        host_name,
        guest_id: "",
        guest_name: "",
        status: "waiting",
        current_round: 0,
        total_rounds: 10,
        pointer_role: "host",
        pointed_direction: "none",
        dodge_result: "pending",
        host_score: 0,
        guest_score: 0,
        phase: "ready",
        last_updated: new Date().toISOString()
    });

    return res.json({
        room_code,
        room_id: room.id
    });
}
