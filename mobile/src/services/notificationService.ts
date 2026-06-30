/**
 * notificationService.ts
 * Active Healing Mind — Push Notification Registration
 *
 * Handles:
 *  1. Requesting notification permission from the OS
 *  2. Fetching the Expo push token from the device
 *  3. Saving the token + opt-in status to the User entity via Base44
 *  4. Clearing the token on logout / opt-out
 */

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

// ─── Base44 SDK import (adjust path to match your project setup) ───
// import { User } from '@/api/entities';

// ─────────────────────────────────────────────────────────────────
// Configure how notifications appear while the app is in foreground
// ─────────────────────────────────────────────────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// ─────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────
export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

export interface RegistrationResult {
  success: boolean;
  token?: string;
  permissionStatus: PermissionStatus;
  error?: string;
}

// ─────────────────────────────────────────────────────────────────
// Request permission + get Expo push token
// ─────────────────────────────────────────────────────────────────
export async function getExpoPushToken(): Promise<{ token: string | null; status: PermissionStatus }> {
  // Push notifications don't work on simulators
  if (!Device.isDevice) {
    console.warn('[Notifications] Push notifications only work on physical devices.');
    return { token: null, status: 'denied' };
  }

  // Check existing permission
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  // Request if not yet determined
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('[Notifications] Permission not granted.');
    return { token: null, status: finalStatus as PermissionStatus };
  }

  // Android requires a notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Active Healing Mind',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#1B4F72', // deep navy brand colour
    });
  }

  // Get the Expo push token
  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId;

  if (!projectId) {
    console.error('[Notifications] No EAS projectId found in app config.');
    return { token: null, status: 'denied' };
  }

  const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
  return { token: tokenData.data, status: 'granted' };
}

// ─────────────────────────────────────────────────────────────────
// Register token for a logged-in user — saves to Base44 User entity
// ─────────────────────────────────────────────────────────────────
export async function registerPushToken(
  userId: string,
  UserEntity: any   // pass in the Base44 User entity client
): Promise<RegistrationResult> {
  try {
    const { token, status } = await getExpoPushToken();

    if (!token) {
      return {
        success: false,
        permissionStatus: status,
        error: status === 'denied'
          ? 'Notification permission denied by user.'
          : 'Could not retrieve push token.',
      };
    }

    // Save token + opt-in flag to the User record
    await UserEntity.update(userId, {
      push_token: token,
      notifications_enabled: true,
    });

    console.log(`[Notifications] Token registered for user ${userId}: ${token}`);

    return { success: true, token, permissionStatus: 'granted' };
  } catch (error: any) {
    console.error('[Notifications] Registration failed:', error);
    return {
      success: false,
      permissionStatus: 'undetermined',
      error: error.message || 'Unknown error during registration.',
    };
  }
}

// ─────────────────────────────────────────────────────────────────
// Unregister — clears token on logout or when user opts out
// ─────────────────────────────────────────────────────────────────
export async function unregisterPushToken(
  userId: string,
  UserEntity: any
): Promise<void> {
  try {
    await UserEntity.update(userId, {
      push_token: null,
      notifications_enabled: false,
    });
    console.log(`[Notifications] Token cleared for user ${userId}`);
  } catch (error) {
    console.error('[Notifications] Failed to clear token:', error);
  }
}

// ─────────────────────────────────────────────────────────────────
// Listen for incoming notifications (foreground + tap handlers)
// Call this once at app startup (e.g. in App.tsx)
// ─────────────────────────────────────────────────────────────────
export function setupNotificationListeners(
  onNotificationReceived?: (notification: Notifications.Notification) => void,
  onNotificationTapped?: (response: Notifications.NotificationResponse) => void
) {
  // Fires when a notification arrives while app is open
  const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
    console.log('[Notifications] Received in foreground:', notification);
    onNotificationReceived?.(notification);
  });

  // Fires when user taps a notification
  const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
    console.log('[Notifications] User tapped notification:', response);
    onNotificationTapped?.(response);
  });

  // Return cleanup function — call on component unmount
  return () => {
    receivedSub.remove();
    responseSub.remove();
  };
}
