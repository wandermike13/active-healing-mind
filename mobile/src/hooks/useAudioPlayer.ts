/**
 * useAudioPlayer.ts — Hook for binaural beat playback during sessions
 * 
 * Manages loading, playing, pausing, timer, and volume control.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { AVPlaybackStatus } from 'expo-av';
import { loadTrack, playTrack, pauseTrack, stopTrack, setVolume, seekTo } from '../services/audioService';

interface UseAudioPlayerReturn {
  isLoaded: boolean;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  volume: number;
  load: (url: string) => Promise<void>;
  play: () => Promise<void>;
  pause: () => Promise<void>;
  stop: () => Promise<void>;
  setVol: (v: number) => Promise<void>;
  onStatusUpdate?: (status: AVPlaybackStatus) => void;
}

export function useAudioPlayer(): UseAudioPlayerReturn {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [volume, setVolState] = useState(1.0);

  const handleStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (!status.isLoaded) {
      setIsLoaded(false);
      setIsPlaying(false);
      return;
    }
    setIsLoaded(true);
    setIsPlaying(status.isPlaying);
    setPositionMs(status.positionMillis || 0);
    setDurationMs(status.durationMillis || 0);
  }, []);

  const load = useCallback(async (url: string) => {
    const sound = await loadTrack(url, handleStatusUpdate);
    setIsLoaded(sound !== null);
  }, [handleStatusUpdate]);

  const play = useCallback(async () => {
    await playTrack();
    setIsPlaying(true);
  }, []);

  const pause = useCallback(async () => {
    await pauseTrack();
    setIsPlaying(false);
  }, []);

  const stop = useCallback(async () => {
    await stopTrack();
    setIsLoaded(false);
    setIsPlaying(false);
    setPositionMs(0);
  }, []);

  const setVol = useCallback(async (v: number) => {
    await setVolume(v);
    setVolState(v);
  }, []);

  return {
    isLoaded,
    isPlaying,
    positionMs,
    durationMs,
    volume,
    load,
    play,
    pause,
    stop,
    setVol,
  };
}
