/**
 * Sync game room state — the core polling endpoint for Two-Device Mode.
 *
 * POST body: {
 *   room_code: string,
 *   device_id: string,
 *   action: "poll" | "start_game" | "point" | "dodge_result" | "swap" | "rematch" | "leave",
 *   payload?: {
 *     direction?: "up" | "down" | "left" | "right",    // for "point"
 *     result?: "success" | "fail" | "timeout",          // for "dodge_result"
 *   }
 * }
 *
 * Returns: { room: object } — the full current room state
 */
export default async function(req, res) {
    const { room_code, device_id, action, payload } = req.body || {};

    if (!room_code || !device_id) {
        return res.json({ error: "room_code and device_id are required" });
    }

    // Find the room
    const rooms = await base44.entities.GameRoom.list({
        filter: { room_code },
        limit: 1
    });

    if (!rooms || rooms.length === 0) {
        return res.json({ error: "Room not found" });
    }

    const room = rooms[0];
    const now = new Date().toISOString();

    // Check if this device is in the room
    const isHost = room.host_id === device_id;
    const isGuest = room.guest_id === device_id;
    if (!isHost && !isGuest) {
        return res.json({ error: "Not authorized for this room" });
    }

    // Handle actions
    switch (action) {
        case "poll":
            // Just return current state, but check for auto-expiry
            const lastUpdated = new Date(room.last_updated);
            const elapsed = Date.now() - lastUpdated.getTime();
            if (elapsed > 5 * 60 * 1000) { // 5 min inactivity
                await base44.entities.GameRoom.update(room.id, {
                    status: "finished",
                    phase: "ready",
                    last_updated: now
                });
                room.status = "finished";
            }
            break;

        case "start_game":
            if (!isHost) return res.json({ error: "Only host can start the game" });
            await base44.entities.GameRoom.update(room.id, {
                status: "playing",
                current_round: 1,
                phase: "ready",
                pointer_role: "host",
                pointed_direction: "none",
                dodge_result: "pending",
                host_score: 0,
                guest_score: 0,
                last_updated: now
            });
            room.status = "playing";
            room.current_round = 1;
            room.phase = "ready";
            break;

        case "point":
            // Pointer picks a direction
            if (!payload || !payload.direction) {
                return res.json({ error: "direction required for point action" });
            }
            const pointerIsHost = room.pointer_role === "host";
            if ((pointerIsHost && !isHost) || (!pointerIsHost && !isGuest)) {
                return res.json({ error: "Not your turn to point" });
            }
            await base44.entities.GameRoom.update(room.id, {
                phase: "dodging",
                pointed_direction: payload.direction,
                dodge_result: "pending",
                last_updated: now
            });
            room.phase = "dodging";
            room.pointed_direction = payload.direction;
            room.dodge_result = "pending";
            break;

        case "dodge_result":
            // Dodger reports their result
            if (!payload || !payload.result) {
                return res.json({ error: "result required for dodge_result action" });
            }
            const dodgerIsHost = room.pointer_role === "guest";
            if ((dodgerIsHost && !isHost) || (!dodgerIsHost && !isGuest)) {
                return res.json({ error: "Not your turn to dodge" });
            }

            // Update score
            let hostScore = room.host_score;
            let guestScore = room.guest_score;
            // Dodger succeeds = dodger gets a point
            // Dodger fails = pointer gets a point
            if (payload.result === "success") {
                if (dodgerIsHost) hostScore++; else guestScore++;
            } else {
                if (dodgerIsHost) guestScore++; else hostScore++;
            }

            await base44.entities.GameRoom.update(room.id, {
                phase: "result",
                dodge_result: payload.result,
                host_score: hostScore,
                guest_score: guestScore,
                last_updated: now
            });
            room.phase = "result";
            room.dodge_result = payload.result;
            room.host_score = hostScore;
            room.guest_score = guestScore;
            break;

        case "swap":
            // Move to next round, swap roles
            const nextRound = room.current_round + 1;
            const isFinished = nextRound > room.total_rounds;
            const nextPointer = room.pointer_role === "host" ? "guest" : "host";

            if (isFinished) {
                await base44.entities.GameRoom.update(room.id, {
                    status: "finished",
                    phase: "ready",
                    last_updated: now
                });
                room.status = "finished";
            } else {
                await base44.entities.GameRoom.update(room.id, {
                    current_round: nextRound,
                    phase: "ready",
                    pointer_role: nextPointer,
                    pointed_direction: "none",
                    dodge_result: "pending",
                    last_updated: now
                });
                room.current_round = nextRound;
                room.phase = "ready";
                room.pointer_role = nextPointer;
                room.pointed_direction = "none";
                room.dodge_result = "pending";
            }
            break;

        case "rematch":
            await base44.entities.GameRoom.update(room.id, {
                status: "playing",
                current_round: 1,
                phase: "ready",
                pointer_role: "host",
                pointed_direction: "none",
                dodge_result: "pending",
                host_score: 0,
                guest_score: 0,
                last_updated: now
            });
            room.status = "playing";
            room.current_round = 1;
            room.phase = "ready";
            room.pointer_role = "host";
            room.host_score = 0;
            room.guest_score = 0;
            break;

        case "leave":
            // Mark room as finished if someone leaves
            await base44.entities.GameRoom.update(room.id, {
                status: "finished",
                last_updated: now
            });
            room.status = "finished";
            break;

        default:
            return res.json({ error: "Unknown action: " + action });
    }

    // Return full room state (strip internal fields)
    return res.json({
        room: {
            room_code: room.room_code,
            host_name: room.host_name,
            guest_name: room.guest_name,
            status: room.status,
            current_round: room.current_round,
            total_rounds: room.total_rounds,
            pointer_role: room.pointer_role,
            pointed_direction: room.pointed_direction,
            dodge_result: room.dodge_result,
            host_score: room.host_score,
            guest_score: room.guest_score,
            phase: room.phase,
            is_host: isHost
        }
    });
}
