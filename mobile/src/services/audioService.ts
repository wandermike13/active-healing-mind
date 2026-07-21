/**
 * audioService.ts — Binaural beat audio playback service
 * 
 * Wraps expo-av Audio for playing binaural beat tracks during sessions.
 * Handles loading, playing, pausing, looping, and cleanup.
 */

import { Audio, AVPlaybackStatus } from 'expo-av';

// ─── Sound instance ───
let currentSound: Audio.Sound | null = null;
let statusUpdateCallback: ((status: AVPlaybackStatus) => void) | null = null;

// ─── Configure audio mode for background playback ───
export async function configureAudioSession(): Promise<void> {
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      interruptionModeIOS: 1, // DoNotMix
      interruptionModeAndroid: 1,
      interruptionPolicyIOS: 'mixWithOthers',
    });
  } catch (error) {
    console.warn('[Audio] Could not configure audio session:', error);
  }
}

// ─── Load a track ───
export async function loadTrack(url: string, onStatusUpdate?: (status: AVPlaybackStatus) => void): Promise<Audio.Sound | null> {
  try {
    // Unload any existing track
    if (currentSound) {
      await currentSound.unloadAsync();
      currentSound = null;
    }

    await configureAudioSession();

    const { sound } = await Audio.Sound.createAsync(
      { uri: url },
      { shouldPlay: false, isLooping: true, volume: 1.0 },
      onStatusUpdate || statusUpdateCallback || undefined
    );

    currentSound = sound;
    if (onStatusUpdate) {
      statusUpdateCallback = onStatusUpdate;
    }

    return sound;
  } catch (error) {
    console.error('[Audio] Failed to load track:', error);
    return null;
  }
}

// ─── Play ───
export async function playTrack(): Promise<void> {
  if (!currentSound) {
    console.warn('[Audio] No track loaded');
    return;
  }
  try {
    await currentSound.playAsync();
  } catch (error) {
    console.error('[Audio] Play failed:', error);
  }
}

// ─── Pause ───
export async function pauseTrack(): Promise<void> {
  if (!currentSound) return;
  try {
    await currentSound.pauseAsync();
  } catch (error) {
    console.error('[Audio] Pause failed:', error);
  }
}

// ─── Stop and unload ───
export async function stopTrack(): Promise<void> {
  if (!currentSound) return;
  try {
    await currentSound.stopAsync();
    await currentSound.unloadAsync();
    currentSound = null;
  } catch (error) {
    console.error('[Audio] Stop failed:', error);
  }
}

// ─── Set volume (0.0 – 1.0) ───
export async function setVolume(volume: number): Promise<void> {
  if (!currentSound) return;
  try {
    await currentSound.setVolumeAsync(Math.max(0, Math.min(1, volume)));
  } catch (error) {
    console.error('[Audio] Set volume failed:', error);
  }
}

// ─── Get current status ───
export async function getStatus(): Promise<AVPlaybackStatus | null> {
  if (!currentSound) return null;
  try {
    return await currentSound.getStatusAsync();
  } catch (error) {
    console.error('[Audio] Get status failed:', error);
    return null;
  }
}

// ─── Check if a track is loaded ───
export function isLoaded(): boolean {
  return currentSound !== null;
}

// ─── Seek to position (ms) ───
export async function seekTo(positionMs: number): Promise<void> {
  if (!currentSound) return;
  try {
    await currentSound.setPositionAsync(positionMs);
  } catch (error) {
    console.error('[Audio] Seek failed:', error);
  }
}
