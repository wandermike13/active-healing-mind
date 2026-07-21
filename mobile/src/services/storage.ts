/**
 * storage.ts — Local persistence helpers
 * 
 * Wraps AsyncStorage for simple key-value storage.
 * Used for: onboarding status, cached user ID, session preferences.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  ONBOARDED: '@ahm:onboarded',
  USER_ID: '@ahm:user_id',
  USER_EMAIL: '@ahm:user_email',
  USER_NAME: '@ahm:user_name',
  IS_PREMIUM: '@ahm:is_premium',
  LAST_TRACK: '@ahm:last_track',
  LAST_DURATION: '@ahm:last_duration',
  LAST_INJURY_AREA: '@ahm:last_injury_area',
  NOTIFICATIONS_PROMPTED: '@ahm:notif_prompted',
};

export const storage = {
  // ─── Onboarding ───
  async getOnboarded(): Promise<boolean> {
    const val = await AsyncStorage.getItem(KEYS.ONBOARDED);
    return val === 'true';
  },

  async setOnboarded(value: boolean): Promise<void> {
    await AsyncStorage.setItem(KEYS.ONBOARDED, String(value));
  },

  // ─── User ───
  async getUserId(): Promise<string | null> {
    return await AsyncStorage.getItem(KEYS.USER_ID);
  },

  async setUserId(id: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.USER_ID, id);
  },

  async getUserEmail(): Promise<string | null> {
    return await AsyncStorage.getItem(KEYS.USER_EMAIL);
  },

  async setUserEmail(email: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.USER_EMAIL, email);
  },

  async getUserName(): Promise<string | null> {
    return await AsyncStorage.getItem(KEYS.USER_NAME);
  },

  async setUserName(name: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.USER_NAME, name);
  },

  async getIsPremium(): Promise<boolean> {
    const val = await AsyncStorage.getItem(KEYS.IS_PREMIUM);
    return val === 'true';
  },

  async setIsPremium(value: boolean): Promise<void> {
    await AsyncStorage.setItem(KEYS.IS_PREMIUM, String(value));
  },

  // ─── Session preferences ───
  async getLastTrack(): Promise<string | null> {
    return await AsyncStorage.getItem(KEYS.LAST_TRACK);
  },

  async setLastTrack(trackId: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.LAST_TRACK, trackId);
  },

  async getLastDuration(): Promise<number | null> {
    const val = await AsyncStorage.getItem(KEYS.LAST_DURATION);
    return val ? parseInt(val, 10) : null;
  },

  async setLastDuration(minutes: number): Promise<void> {
    await AsyncStorage.setItem(KEYS.LAST_DURATION, String(minutes));
  },

  async getLastInjuryArea(): Promise<string | null> {
    return await AsyncStorage.getItem(KEYS.LAST_INJURY_AREA);
  },

  async setLastInjuryArea(area: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.LAST_INJURY_AREA, area);
  },

  // ─── Notifications ───
  async getNotifPrompted(): Promise<boolean> {
    const val = await AsyncStorage.getItem(KEYS.NOTIFICATIONS_PROMPTED);
    return val === 'true';
  },

  async setNotifPrompted(value: boolean): Promise<void> {
    await AsyncStorage.setItem(KEYS.NOTIFICATIONS_PROMPTED, String(value));
  },

  // ─── Clear all ───
  async clearAll(): Promise<void> {
    await AsyncStorage.multiRemove(Object.values(KEYS));
  },
};
