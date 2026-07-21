/**
 * useSession.ts — Hook for the complete session lifecycle
 * 
 * Orchestrates: track selection → pain before → audio playback (with timer)
 * → pain after → save to backend → return summary.
 * 
 * Includes haptic feedback at key moments:
 * - Light impact on session start
 * - Success notification on session save
 * - Heavy impact on milestone achievement
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { useApp } from '../context/AppContext';
import { useAudioPlayer } from './useAudioPlayer';
import { api } from '../services/api';
import { storage } from '../services/storage';
import { getTrackById } from '../services/api';

interface SessionSummary {
  sessionNumber: number;
  painImprovement: number;
  improvementPct: number;
  milestone: string | null;
  trackName: string;
}

interface UseSessionReturn {
  // Timer
  elapsedSeconds: number;
  totalSeconds: number;
  remainingSeconds: number;
  isTimerRunning: boolean;

  // Audio
  audio: ReturnType<typeof useAudioPlayer>;

  // Session lifecycle
  startSession: () => Promise<void>;
  endSession: () => Promise<void>;
  cancelSession: () => Promise<void>;
  saveSession: (notes?: string) => Promise<SessionSummary | null>;

  // Summary
  summary: SessionSummary | null;
  isSaving: boolean;
  error: string | null;
}

// Haptic helper — no-op on web
function haptic(type: 'light' | 'medium' | 'heavy' | 'success') {
  if (Platform.OS === 'web') return;
  switch (type) {
    case 'light':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      break;
    case 'medium':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      break;
    case 'heavy':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      break;
    case 'success':
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      break;
  }
}

export function useSession(): UseSessionReturn {
  const {
    userId,
    selectedTrackId,
    sessionDuration,
    painBefore,
    painAfter,
    injuryArea,
    setCurrentSessionStep,
    resetSession,
    refreshProfile,
    setLastTrack,
  } = useApp() as any;

  const audio = useAudioPlayer();

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const totalSeconds = sessionDuration * 60;

  // ─── Timer tick ───
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds(prev => {
          const next = prev + 1;
          if (next >= totalSeconds) {
            // Session complete — stop everything
            setIsTimerRunning(false);
            audio.pause();
            haptic('medium'); // Session end haptic
            setCurrentSessionStep('pain_after');
            return totalSeconds;
          }
          return next;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning, totalSeconds]);

  // ─── Start: load audio and begin playback ───
  const startSession = useCallback(async () => {
    if (!selectedTrackId) {
      setError('No track selected');
      return;
    }

    const track = getTrackById(selectedTrackId);
    setError(null);
    setElapsedSeconds(0);

    haptic('light'); // Session start haptic

    await audio.load(track.url);
    await audio.play();
    setIsTimerRunning(true);
    setCurrentSessionStep('playing');

    // Save last track preference
    await storage.setLastTrack(selectedTrackId);
    await storage.setLastDuration(sessionDuration);
    await storage.setLastInjuryArea(injuryArea);
  }, [selectedTrackId, sessionDuration, injuryArea, audio, setCurrentSessionStep]);

  // ─── End: stop audio and timer, move to pain after ───
  const endSession = useCallback(async () => {
    setIsTimerRunning(false);
    await audio.stop();
    setElapsedSeconds(0);
    haptic('medium'); // Manual end haptic
    setCurrentSessionStep('pain_after');
  }, [audio, setCurrentSessionStep]);

  // ─── Cancel: stop everything and reset ───
  const cancelSession = useCallback(async () => {
    setIsTimerRunning(false);
    await audio.stop();
    setElapsedSeconds(0);
    setError(null);
    resetSession();
  }, [audio, resetSession]);

  // ─── Save: send to backend ───
  const saveSession = useCallback(async (notes?: string): Promise<SessionSummary | null> => {
    if (!userId || painBefore === null || painAfter === null) {
      setError('Missing session data');
      return null;
    }

    setIsSaving(true);
    setError(null);

    try {
      const result = await api.completeSession({
        user_id: userId,
        pain_before: painBefore,
        pain_after: painAfter,
        injury_area: injuryArea,
        binaural_beat_used: selectedTrackId || 'healing_delta_2hz',
        notes: notes || '',
      });

      const track = getTrackById(selectedTrackId || 'healing_delta_2hz');

      const sessionSummary: SessionSummary = {
        sessionNumber: result.session_number,
        painImprovement: result.pain_improvement,
        improvementPct: result.improvement_pct,
        milestone: result.milestone,
        trackName: track.name,
      };

      setSummary(sessionSummary);

      // Haptic feedback based on outcome
      if (result.milestone) {
        haptic('heavy'); // Milestone achieved — strong haptic
      } else {
        haptic('success'); // Session saved — success haptic
      }

      // Refresh profile to update session count
      await refreshProfile();

      setIsSaving(false);
      return sessionSummary;
    } catch (err: any) {
      setError(err.message || 'Failed to save session');
      setIsSaving(false);
      return null;
    }
  }, [userId, painBefore, painAfter, injuryArea, selectedTrackId, refreshProfile]);

  return {
    elapsedSeconds,
    totalSeconds,
    remainingSeconds: totalSeconds - elapsedSeconds,
    isTimerRunning,
    audio,
    startSession,
    endSession,
    cancelSession,
    saveSession,
    summary,
    isSaving,
    error,
  };
}
