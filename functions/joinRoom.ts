/**
 * Join an existing game room using a 4-character room code.
 *
 * POST body: { room_code: string, guest_id: string, guest_name: string }
 * Returns: { success: boolean, room?: object, error?: string }
 */
export default async function(req, res) {
    const { room_code, guest_id, guest_name } = req.body || {};

    if (!room_code || !guest_id || !guest_name) {
        return res.json({ success: false, error: "room_code, guest_id, and guest_name are required" });
    }

    // Find the room
    const rooms = await base44.entities.GameRoom.list({
        filter: { room_code, status: "waiting" },
        limit: 1
    });

    if (!rooms || rooms.length === 0) {
        return res.json({ success: false, error: "Room not found or already full" });
    }

    const room = rooms[0];

    // Check if already has a guest
    if (room.guest_id && room.guest_id !== "") {
        return res.json({ success: false, error: "Room is already full" });
    }

    // Join the room
    const updated = await base44.entities.GameRoom.update(room.id, {
        guest_id,
        guest_name,
        status: "connected",
        last_updated: new Date().toISOString()
    });

    return res.json({
        success: true,
        room: {
            room_code: updated.room_code,
            host_name: updated.host_name,
            guest_name: updated.guest_name,
            status: updated.status,
            total_rounds: updated.total_rounds
        }
    });
}
