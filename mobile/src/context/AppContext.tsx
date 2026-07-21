/**
 * AppContext.tsx — Global app state
 * 
 * Manages user identity, premium status, and session state across the app.
 * Hydrates from AsyncStorage on launch.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { storage } from '../services/storage';
import { api, UserProfile } from '../services/api';

interface AppContextValue {
  // User
  userId: string | null;
  userEmail: string | null;
  userName: string | null;
  profile: UserProfile | null;
  isPremium: boolean;
  isLoading: boolean;

  // Auth
  setUserId: (id: string) => Promise<void>;
  setUserEmail: (email: string) => Promise<void>;
  setUserName: (name: string) => Promise<void>;

  // Profile
  refreshProfile: () => Promise<void>;
  setPremium: (value: boolean) => Promise<void>;

  // Session state
  currentSessionStep: SessionStep;
  setCurrentSessionStep: (step: SessionStep) => void;
  selectedTrackId: string | null;
  setSelectedTrackId: (id: string) => void;
  sessionDuration: number;
  setSessionDuration: (mins: number) => void;
  painBefore: number | null;
  setPainBefore: (val: number) => void;
  painAfter: number | null;
  setPainAfter: (val: number) => void;
  injuryArea: string;
  setInjuryArea: (area: string) => void;
  resetSession: () => void;

  // Onboarding
  hasOnboarded: boolean;
  setHasOnboarded: (value: boolean) => Promise<void>;
}

export type SessionStep = 'idle' | 'select_track' | 'pain_before' | 'playing' | 'pain_after' | 'summary';

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserIdState] = useState<string | null>(null);
  const [userEmail, setUserEmailState] = useState<string | null>(null);
  const [userName, setUserNameState] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasOnboarded, setHasOnboardedState] = useState(false);

  // Session state
  const [currentSessionStep, setCurrentSessionStep] = useState<SessionStep>('idle');
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [sessionDuration, setSessionDuration] = useState(10);
  const [painBefore, setPainBefore] = useState<number | null>(null);
  const [painAfter, setPainAfter] = useState<number | null>(null);
  const [injuryArea, setInjuryArea] = useState('Lower Back');

  // ─── Hydrate from storage on launch ───
  useEffect(() => {
    (async () => {
      const [id, email, name, premium, onboarded] = await Promise.all([
        storage.getUserId(),
        storage.getUserEmail(),
        storage.getUserName(),
        storage.getIsPremium(),
        storage.getOnboarded(),
      ]);

      setUserIdState(id);
      setUserEmailState(email);
      setUserNameState(name);
      setIsPremium(premium);
      setHasOnboardedState(onboarded);

      // Restore last session prefs
      const [lastTrack, lastDuration, lastArea] = await Promise.all([
        storage.getLastTrack(),
        storage.getLastDuration(),
        storage.getLastInjuryArea(),
      ]);
      if (lastTrack) setSelectedTrackId(lastTrack);
      if (lastDuration) setSessionDuration(lastDuration);
      if (lastArea) setInjuryArea(lastArea);

      setIsLoading(false);
    })();
  }, []);

  // ─── Refresh profile from backend ───
  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await api.getUserProfile(userId);
      if (res.success && res.profile) {
        setProfile(res.profile);
        setIsPremium(res.profile.is_premium);
        await storage.setIsPremium(res.profile.is_premium);
      }
    } catch (error) {
      console.warn('[Context] Could not refresh profile:', error);
    }
  }, [userId]);

  // Refresh profile when userId changes
  useEffect(() => {
    if (userId) {
      refreshProfile();
    }
  }, [userId, refreshProfile]);

  // ─── Setters that persist to storage ───
  const setUserId = async (id: string) => {
    setUserIdState(id);
    await storage.setUserId(id);
  };

  const setUserEmail = async (email: string) => {
    setUserEmailState(email);
    await storage.setUserEmail(email);
  };

  const setUserName = async (name: string) => {
    setUserNameState(name);
    await storage.setUserName(name);
  };

  const setPremium = async (value: boolean) => {
    setIsPremium(value);
    await storage.setIsPremium(value);
  };

  const setHasOnboarded = async (value: boolean) => {
    setHasOnboardedState(value);
    await storage.setOnboarded(value);
  };

  // ─── Reset session state ───
  const resetSession = () => {
    setCurrentSessionStep('idle');
    setPainBefore(null);
    setPainAfter(null);
  };

  return (
    <AppContext.Provider
      value={{
        userId,
        userEmail,
        userName,
        profile,
        isPremium,
        isLoading,
        setUserId,
        setUserEmail,
        setUserName,
        refreshProfile,
        setPremium,
        currentSessionStep,
        setCurrentSessionStep,
        selectedTrackId,
        setSelectedTrackId,
        sessionDuration,
        setSessionDuration,
        painBefore,
        setPainBefore,
        painAfter,
        setPainAfter,
        injuryArea,
        setInjuryArea,
        resetSession,
        hasOnboarded,
        setHasOnboarded,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
