/**
 * usePushNotifications.ts
 * Active Healing Mind — React hook for push notification management
 *
 * Drop this into any screen to handle the full registration lifecycle.
 *
 * Usage:
 *   const { isRegistered, isLoading, error, register, unregister } = usePushNotifications(userId);
 */

import { useState, useEffect, useCallback } from 'react';
import { registerPushToken, unregisterPushToken, setupNotificationListeners } from '../services/notificationService';
import * as Notifications from 'expo-notifications';

// import { User } from '@/api/entities';  // ← uncomment in your project

interface UsePushNotificationsReturn {
  isRegistered: boolean;
  isLoading: boolean;
  error: string | null;
  register: () => Promise<void>;
  unregister: () => Promise<void>;
  lastNotification: Notifications.Notification | null;
}

export function usePushNotifications(
  userId: string | null,
  UserEntity: any   // pass in the Base44 User entity client
): UsePushNotificationsReturn {
  const [isRegistered, setIsRegistered] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastNotification, setLastNotification] = useState<Notifications.Notification | null>(null);

  // Set up notification listeners when the hook mounts
  useEffect(() => {
    const cleanup = setupNotificationListeners(
      (notification) => setLastNotification(notification),
      (response) => {
        // Handle navigation or actions when user taps a notification
        const data = response.notification.request.content.data;
        console.log('[Hook] Notification tapped, data:', data);
        // e.g. navigate to session screen if data.type === 'session_reminder'
      }
    );
    return cleanup;
  }, []);

  const register = useCallback(async () => {
    if (!userId) {
      setError('No user ID — cannot register for notifications.');
      return;
    }

    setIsLoading(true);
    setError(null);

    const result = await registerPushToken(userId, UserEntity);

    if (result.success) {
      setIsRegistered(true);
    } else {
      setError(result.error || 'Registration failed.');
    }

    setIsLoading(false);
  }, [userId, UserEntity]);

  const unregister = useCallback(async () => {
    if (!userId) return;

    setIsLoading(true);
    await unregisterPushToken(userId, UserEntity);
    setIsRegistered(false);
    setIsLoading(false);
  }, [userId, UserEntity]);

  return { isRegistered, isLoading, error, register, unregister, lastNotification };
}
