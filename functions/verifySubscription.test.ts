import { describe, it, expect, beforeEach, vi } from 'vitest';
import verifySubscription from './verifySubscription';
import { Request, Response } from 'express';

describe('verifySubscription', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });

    req = {
      body: {},
    };

    res = {
      json: jsonMock,
      status: statusMock,
    };

    // Set environment variables
    process.env.REVENUECAT_API_KEY = 'test-api-key';
    process.env.BASE44_SERVICE_TOKEN = 'test-service-token';
  });

  describe('Input Validation', () => {
    it('should return 400 if user_id is missing', async () => {
      req.body = { app_user_id: 'test-app-user-id' };

      await verifySubscription(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: 'Missing user_id or app_user_id',
      });
    });

    it('should return 400 if app_user_id is missing', async () => {
      req.body = { user_id: 'test-user-id' };

      await verifySubscription(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: 'Missing user_id or app_user_id',
      });
    });
  });

  describe('RevenueCat API Errors', () => {
    it('should return 500 if REVENUECAT_API_KEY is not set', async () => {
      delete process.env.REVENUECAT_API_KEY;
      req.body = { user_id: 'user-1', app_user_id: 'app-user-1' };

      await verifySubscription(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: 'RevenueCat API key not configured',
      });
    });

    it('should handle 404 from RevenueCat (new user)', async () => {
      req.body = { user_id: 'user-1', app_user_id: 'app-user-new' };

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      });

      await verifySubscription(req as Request, res as Response);

      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        is_ad_free: false,
        entitlements: [],
        synced_at: expect.any(String),
      });
    });

    it('should handle RevenueCat API errors', async () => {
      req.body = { user_id: 'user-1', app_user_id: 'app-user-1' };

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      await verifySubscription(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: expect.stringContaining('RevenueCat API error'),
      });
    });
  });

  describe('Entitlement Processing', () => {
    it('should detect active ad-free entitlement', async () => {
      req.body = { user_id: 'user-1', app_user_id: 'app-user-1' };

      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            subscriber: {
              entitlements: {
                lifedog_ad_free: {
                  expires_date: null, // Active (no expiration)
                },
              },
            },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}), // User update response
        });

      await verifySubscription(req as Request, res as Response);

      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        is_ad_free: true,
        entitlements: ['lifedog_ad_free'],
        synced_at: expect.any(String),
      });
    });

    it('should detect expired entitlements', async () => {
      req.body = { user_id: 'user-1', app_user_id: 'app-user-1' };

      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            subscriber: {
              entitlements: {
                lifedog_ad_free: {
                  expires_date: '2026-01-01T00:00:00Z', // Expired
                },
              },
            },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        });

      await verifySubscription(req as Request, res as Response);

      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        is_ad_free: false,
        entitlements: [],
        synced_at: expect.any(String),
      });
    });

    it('should handle multiple entitlements', async () => {
      req.body = { user_id: 'user-1', app_user_id: 'app-user-1' };

      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            subscriber: {
              entitlements: {
                lifedog_ad_free: {
                  expires_date: null,
                },
                lifedog_premium: {
                  expires_date: null,
                },
                lifedog_expired: {
                  expires_date: '2026-01-01T00:00:00Z',
                },
              },
            },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        });

      await verifySubscription(req as Request, res as Response);

      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        is_ad_free: true,
        entitlements: expect.arrayContaining([
          'lifedog_ad_free',
          'lifedog_premium',
        ]),
        synced_at: expect.any(String),
      });
    });

    it('should return empty entitlements if customer has none', async () => {
      req.body = { user_id: 'user-1', app_user_id: 'app-user-1' };

      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            subscriber: {
              entitlements: {},
            },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        });

      await verifySubscription(req as Request, res as Response);

      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        is_ad_free: false,
        entitlements: [],
        synced_at: expect.any(String),
      });
    });
  });

  describe('User Profile Update', () => {
    it('should update user profile with subscription status', async () => {
      req.body = { user_id: 'user-1', app_user_id: 'app-user-1' };

      const fetchMock = vi.fn();
      global.fetch = fetchMock;

      fetchMock
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            subscriber: {
              entitlements: {
                lifedog_ad_free: {
                  expires_date: null,
                },
              },
            },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        });

      await verifySubscription(req as Request, res as Response);

      // Second fetch call should be to update user
      const secondCall = fetchMock.mock.calls[1];
      expect(secondCall[0]).toContain('entities/User/user-1');
      expect(secondCall[1].method).toBe('PATCH');
      expect(JSON.parse(secondCall[1].body as string).data).toEqual({
        is_ad_free: true,
        subscription_entitlements: ['lifedog_ad_free'],
        last_subscription_check: expect.any(String),
      });
    });

    it('should not fail if user update fails', async () => {
      req.body = { user_id: 'user-1', app_user_id: 'app-user-1' };

      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            subscriber: {
              entitlements: {
                lifedog_ad_free: {
                  expires_date: null,
                },
              },
            },
          }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          statusText: 'Internal Server Error',
        });

      await verifySubscription(req as Request, res as Response);

      // Should still return success with subscription data
      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        is_ad_free: true,
        entitlements: ['lifedog_ad_free'],
        synced_at: expect.any(String),
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      req.body = { user_id: 'user-1', app_user_id: 'app-user-1' };

      global.fetch = vi.fn().mockRejectedValueOnce(new Error('Network error'));

      await verifySubscription(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: 'Network error',
      });
    });
  });
});
