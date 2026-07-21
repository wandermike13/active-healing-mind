import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

/**
 * Verifies a user's RevenueCat subscription / purchase status via their REST API.
 *
 * Supports TWO apps:
 *   - Active Healing Mind  → entitlement "ahm_pro"      → updates is_premium
 *   - Life Dog             → entitlement "lifedog_ad_free" → updates is_ad_free
 *
 * POST body: {
 *   revenuecat_user_id: string,   // RevenueCat app user ID (usually same as user_id)
 *   user_id: string,              // Base44 User entity ID
 *   app: "ahm" | "lifedog"        // Which app to check (default: "ahm")
 * }
 * Returns: {
 *   is_premium: boolean,          // AHM only
 *   is_ad_free: boolean,          // Life Dog only
 *   entitlement: string | null,
 *   expires_at: string | null,
 *   updated: boolean
 * }
 *
 * Requires REVENUECAT_SECRET_API_KEY environment variable.
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { revenuecat_user_id, user_id, app = "ahm" } = await req.json();

    if (!revenuecat_user_id) {
      return Response.json({ error: "revenuecat_user_id is required" }, { status: 400 });
    }

    // Get RevenueCat secret API key from environment
    const rcSecretKey = Deno.env.get("REVENUECAT_SECRET_API_KEY");
    if (!rcSecretKey) {
      return Response.json({
        error: "REVENUECAT_SECRET_API_KEY not configured. Set it via secrets."
      }, { status: 500 });
    }

    // Call RevenueCat REST API to get subscriber info
    const rcResponse = await fetch(
      `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(revenuecat_user_id)}`,
      {
        headers: {
          "Authorization": `Bearer ${rcSecretKey}`,
          "Content-Type": "application/json"
        }
      }
    );

    if (!rcResponse.ok) {
      return Response.json({
        error: `RevenueCat API returned ${rcResponse.status}`,
        is_premium: false,
        is_ad_free: false
      }, { status: 502 });
    }

    const rcData = await rcResponse.json();
    const subscriber = rcData.subscriber || {};
    const entitlements = subscriber.entitlements || {};

    // Determine which entitlement to check based on app
    let entitlementKey: string;
    let resultField: "is_premium" | "is_ad_free";
    let userEntityField: string;

    if (app === "lifedog") {
      entitlementKey = "lifedog_ad_free";
      resultField = "is_ad_free";
      userEntityField = "is_ad_free";
    } else {
      entitlementKey = "ahm_pro";
      resultField = "is_premium";
      userEntityField = "is_premium";
    }

    const entitlement = entitlements[entitlementKey];

    let isActive = false;
    let expiresAt = null;

    if (entitlement) {
      isActive = entitlement.isActive !== false;
      expiresAt = entitlement.expires_at || null;

      // Check if expired (for subscriptions — non-consumable won't have expires_at)
      if (expiresAt) {
        const expiry = new Date(expiresAt);
        if (expiry < new Date()) {
          isActive = false;
        }
      }
    }

    // Update User entity if user_id was provided
    let updated = false;
    if (user_id) {
      try {
        const user = await base44.entities.User.get(user_id);
        if (user && user[userEntityField] !== isActive) {
          await base44.entities.User.update(user_id, { [userEntityField]: isActive });
          updated = true;
        }
      } catch (e) {
        // User update failed — still return the status
      }
    }

    const response: Record<string, any> = {
      entitlement: isActive ? entitlementKey : null,
      expires_at: expiresAt,
      updated: updated
    };
    response[resultField] = isActive;

    return Response.json(response);

  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
});
