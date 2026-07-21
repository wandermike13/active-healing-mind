import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// ─────────────────────────────────────────────
// Notification Templates
// ─────────────────────────────────────────────
type NotificationType =
  | "session_reminder"
  | "streak_milestone"
  | "pain_checkin"
  | "session_complete"
  | "weekly_summary"
  | "custom";

interface NotificationTemplate {
  title: string;
  body: string;
}

function getTemplate(
  type: NotificationType,
  params: Record<string, any> = {}
): NotificationTemplate {
  switch (type) {
    case "session_reminder":
      return {
        title: "Time for your healing session 🎧",
        body: params.name
          ? `Hey ${params.name}, your binaural beat session is ready. Just 10 minutes today.`
          : "Your binaural beat session is ready. Just 10 minutes today."
      };
    case "streak_milestone":
      return {
        title: `${params.streak || "?"}-day streak! 🔥`,
        body: `You've completed ${params.streak} sessions in a row. Your body is responding — keep going.`
      };
    case "pain_checkin":
      return {
        title: "Quick check-in 📋",
        body: "How's your pain level today? Log it in the app to track your progress."
      };
    case "session_complete":
      return {
        title: "Session complete ✅",
        body: params.pain_before && params.pain_after
          ? `Pain went from ${params.pain_before} → ${params.pain_after}. Great work.`
          : "Great work finishing your session today."
      };
    case "weekly_summary":
      return {
        title: "Your week in review 📊",
        body: params.sessions_count
          ? `You completed ${params.sessions_count} sessions this week. Check your progress report.`
          : "Your weekly healing summary is ready. Tap to view."
      };
    case "custom":
    default:
      return {
        title: params.title || "Active Healing Mind",
        body: params.body || ""
      };
  }
}

// ─────────────────────────────────────────────
// Quiet Hours Check (Tokyo time, JST = UTC+9)
// ─────────────────────────────────────────────
function isQuietHours(): boolean {
  const now = new Date();
  const jstHour = (now.getUTCHours() + 9) % 24;
  // Quiet between 10pm (22) and 7am (7)
  return jstHour >= 22 || jstHour < 7;
}

// ─────────────────────────────────────────────
// Send a single push via Expo
// ─────────────────────────────────────────────
async function sendExpoNotification(
  pushToken: string,
  title: string,
  body: string,
  data: Record<string, any> = {}
): Promise<{ success: boolean; reason?: string; message?: string; raw?: any }> {
  const expoResponse = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      "Accept": "application/json",
      "Accept-Encoding": "gzip, deflate",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      to: pushToken,
      title,
      body,
      data,
      sound: "default",
      priority: "high"
    })
  });

  const result = await expoResponse.json();

  if (result?.data?.status === "error") {
    const errorCode = result.data.details?.error || "UNKNOWN_ERROR";
    return {
      success: false,
      reason: errorCode,
      message: result.data.message || "Push notification failed",
      raw: result
    };
  }

  return { success: true, raw: result };
}

// ─────────────────────────────────────────────
// Main Handler
// ─────────────────────────────────────────────
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const payload = await req.json();
    const {
      user_id,
      user_ids,          // optional array for batch sends
      notification_type = "custom",
      template_params = {},
      title,
      body,
      data = {},
      force = false      // override quiet hours if true
    } = payload;

    // Quiet hours check (skip if forced)
    if (!force && isQuietHours()) {
      return Response.json({
        success: false,
        reason: "quiet_hours",
        message: "Notification suppressed — quiet hours active (10pm–7am JST). Pass force:true to override."
      });
    }

    // ── Batch mode: send to multiple users ──
    if (user_ids && Array.isArray(user_ids) && user_ids.length > 0) {
      const results: Record<string, any> = {};
      let sent = 0, skipped = 0, failed = 0;

      for (const uid of user_ids) {
        try {
          const user = await base44.entities.User.get(uid);
          if (!user?.push_token) {
            results[uid] = { status: "skipped", reason: "no_push_token" };
            skipped++;
            continue;
          }

          const isValid =
            user.push_token.startsWith("ExponentPushToken[") ||
            user.push_token.startsWith("ExpoPushToken[");

          if (!isValid) {
            results[uid] = { status: "skipped", reason: "invalid_token_format" };
            skipped++;
            continue;
          }

          const params = { ...template_params, name: user.full_name };
          const tmpl = getTemplate(notification_type as NotificationType, params);
          const finalTitle = title || tmpl.title;
          const finalBody = body || tmpl.body;

          const result = await sendExpoNotification(user.push_token, finalTitle, finalBody, data);

          if (result.success) {
            results[uid] = { status: "sent" };
            sent++;
          } else {
            // Clear stale tokens automatically
            if (result.reason === "DeviceNotRegistered") {
              await base44.entities.User.update(uid, { push_token: null });
            }
            results[uid] = { status: "failed", reason: result.reason };
            failed++;
          }
        } catch (e) {
          results[uid] = { status: "error", reason: e.message };
          failed++;
        }
      }

      return Response.json({
        success: true,
        mode: "batch",
        summary: { sent, skipped, failed, total: user_ids.length },
        results
      });
    }

    // ── Single user mode ──
    if (!user_id) {
      return Response.json(
        { error: "Provide either user_id (single) or user_ids (batch)" },
        { status: 400 }
      );
    }

    let user;
    try {
      user = await base44.entities.User.get(user_id);
    } catch (e) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const pushToken = user.push_token;

    if (!pushToken) {
      return Response.json({
        success: false,
        reason: "no_push_token",
        message: "User has not registered a push token."
      });
    }

    const isValidToken =
      pushToken.startsWith("ExponentPushToken[") ||
      pushToken.startsWith("ExpoPushToken[");

    if (!isValidToken) {
      return Response.json(
        { error: "Invalid push token format" },
        { status: 400 }
      );
    }

    const params = { ...template_params, name: user.full_name };
    const tmpl = getTemplate(notification_type as NotificationType, params);
    const finalTitle = title || tmpl.title;
    const finalBody = body || tmpl.body;

    if (!finalBody) {
      return Response.json(
        { error: "No body text — provide body or a valid notification_type" },
        { status: 400 }
      );
    }

    const result = await sendExpoNotification(pushToken, finalTitle, finalBody, data);

    if (!result.success) {
      if (result.reason === "DeviceNotRegistered") {
        await base44.entities.User.update(user_id, { push_token: null });
      }
      return Response.json({
        success: false,
        reason: result.reason,
        message: result.message
      });
    }

    return Response.json({
      success: true,
      mode: "single",
      recipient: user.email,
      notification_type,
      title: finalTitle,
      body: finalBody,
      expo_response: result.raw
    });

  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
});
