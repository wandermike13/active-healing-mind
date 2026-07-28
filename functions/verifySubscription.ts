import { Request, Response } from 'express';

/**
 * Life Dog RevenueCat Subscription Verification
 * 
 * Called on app launch to sync subscription entitlements with user profile.
 * Updates `User.is_ad_free` based on current RevenueCat entitlements.
 * 
 * Request body:
 * {
 *   "user_id": "string",
 *   "app_user_id": "string (RevenueCat app user ID)"
 * }
 * 
 * Returns:
 * {
 *   "success": true,
 *   "is_ad_free": boolean,
 *   "entitlements": string[],
 *   "synced_at": timestamp
 * }
 */

interface VerifySubscriptionRequest {
  user_id: string;
  app_user_id: string;
}

interface RevenueCatCustomerResponse {
  subscriber: {
    entitlements: Record<string, {
      expires_date: string | null;
    }>;
    subscriptions: Record<string, any>;
  };
}

export default async function verifySubscription(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { user_id, app_user_id } = req.body as VerifySubscriptionRequest;

    // Validate inputs
    if (!user_id || !app_user_id) {
      res.status(400).json({
        success: false,
        error: 'Missing user_id or app_user_id',
      });
      return;
    }

    const revenueCatApiKey = process.env.REVENUECAT_API_KEY;
    if (!revenueCatApiKey) {
      console.error('REVENUECAT_API_KEY not configured');
      res.status(500).json({
        success: false,
        error: 'RevenueCat API key not configured',
      });
      return;
    }

    // Fetch customer data from RevenueCat
    const revenueCatUrl = `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(
      app_user_id
    )}`;

    const revenueCatResponse = await fetch(revenueCatUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${revenueCatApiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!revenueCatResponse.ok) {
      if (revenueCatResponse.status === 404) {
        // Customer not found — new user, no entitlements
        res.json({
          success: true,
          is_ad_free: false,
          entitlements: [],
          synced_at: new Date().toISOString(),
        });
        return;
      }

      throw new Error(
        `RevenueCat API error: ${revenueCatResponse.status} ${revenueCatResponse.statusText}`
      );
    }

    const customerData: RevenueCatCustomerResponse =
      await revenueCatResponse.json();
    const entitlements = customerData.subscriber.entitlements || {};

    // Check if lifedog_ad_free is active
    const adFreeEntitlement = entitlements.lifedog_ad_free;
    const isAdFree =
      adFreeEntitlement && adFreeEntitlement.expires_date === null;

    // Get list of active entitlements
    const activeEntitlements = Object.entries(entitlements)
      .filter(([, data]) => data.expires_date === null)
      .map(([key]) => key);

    // Update user profile in Base44 (via service role to bypass RLS)
    const updateUserUrl = new URL(
      `https://api.base44.com/v1/entities/User/${user_id}`,
      process.env.BASE44_API_URL || 'https://api.base44.com'
    );

    const updateResponse = await fetch(updateUserUrl.toString(), {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${process.env.BASE44_SERVICE_TOKEN || ''}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        data: {
          is_ad_free: isAdFree,
          subscription_entitlements: activeEntitlements,
          last_subscription_check: new Date().toISOString(),
        },
      }),
    });

    if (!updateResponse.ok) {
      console.warn(
        `Failed to update user subscription status: ${updateResponse.status}`
      );
      // Don't fail the whole request if user update fails
      // RevenueCat data is correct; local sync may catch up later
    }

    res.json({
      success: true,
      is_ad_free: isAdFree,
      entitlements: activeEntitlements,
      synced_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error('verifySubscription error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
