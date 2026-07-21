/**
 * SessionFlowScreen.tsx — Multi-step session flow
 * 
 * Steps:
 *   1. select_track — choose binaural beat + duration + injury area
 *   2. pain_before — log pain level before session
 *   3. playing — audio playback with countdown timer
 *   4. pain_after — log pain level after session
 *   5. summary — show results + save to backend
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useApp, SessionStep } from '../context/AppContext';
import { useSession } from '../hooks/useSession';
import { colors, spacing, fontSize, borderRadius } from '../theme/colors';
import { TRACKS, SESSION_DURATIONS, INJURY_AREAS } from '../theme/tracks';
import TrackCard from '../components/TrackCard';
import PainSlider from '../components/PainSlider';
import SessionSummary from '../components/SessionSummary';

interface Props {
  onComplete: () => void;
  onCancel: () => void;
  onGoPaywall: () => void;
}

export default function SessionFlowScreen({ onComplete, onCancel, onGoPaywall }: Props) {
  const {
    isPremium,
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
    currentSessionStep,
    setCurrentSessionStep,
    resetSession,
  } = useApp();

  const session = useSession();
  const [notes, setNotes] = useState('');

  // ─── Step: SELECT TRACK ───
  if (currentSessionStep === 'idle' || currentSessionStep === 'select_track') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.stepTitle}>Choose Your Track</Text>
        <Text style={styles.stepSubtitle}>Select a binaural beat for this session</Text>

        {TRACKS.map(track => (
          <TrackCard
            key={track.id}
            track={track}
            isSelected={selectedTrackId === track.id}
            isLocked={!track.isFree && !isPremium}
            onPress={() => {
              setSelectedTrackId(track.id);
            }}
          />
        ))}

        {/* Duration selector */}
        <Text style={styles.sectionLabel}>Session Duration</Text>
        <View style={styles.durationRow}>
          {SESSION_DURATIONS.map(d => (
            <TouchableOpacity
              key={d.value}
              style={[
                styles.durationButton,
                sessionDuration === d.value && styles.durationButtonActive,
              ]}
              onPress={() => setSessionDuration(d.value)}
            >
              <Text
                style={[
                  styles.durationText,
                  sessionDuration === d.value && styles.durationTextActive,
                ]}
              >
                {d.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Injury area selector */}
        <Text style={styles.sectionLabel}>Focus Area</Text>
        <View style={styles.areaGrid}>
          {INJURY_AREAS.map(area => (
            <TouchableOpacity
              key={area}
              style={[
                styles.areaButton,
                injuryArea === area && styles.areaButtonActive,
              ]}
              onPress={() => setInjuryArea(area)}
            >
              <Text
                style={[
                  styles.areaText,
                  injuryArea === area && styles.areaTextActive,
                ]}
              >
                {area}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Continue button */}
        <TouchableOpacity
          style={[styles.primaryButton, !selectedTrackId && styles.disabledButton]}
          onPress={() => setCurrentSessionStep('pain_before')}
          disabled={!selectedTrackId}
        >
          <Text style={styles.primaryButtonText}>Continue</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // ─── Step: PAIN BEFORE ───
  if (currentSessionStep === 'pain_before') {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.stepTitle}>Before We Begin</Text>
          <Text style={styles.stepSubtitle}>Rate your current pain level</Text>

          {painBefore !== null && (
            <PainSlider value={painBefore} onChange={setPainBefore} label="Pain Right Now" />
          )}

          {painBefore === null && (
            <PainSlider value={5} onChange={setPainBefore} label="Pain Right Now" />
          )}

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => {
              if (painBefore === null) setPainBefore(5);
              session.startSession();
            }}
          >
            <Text style={styles.primaryButtonText}>Begin Session</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelButton} onPress={() => setCurrentSessionStep('select_track')}>
            <Text style={styles.cancelButtonText}>Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ─── Step: PLAYING ───
  if (currentSessionStep === 'playing') {
    const remaining = session.remainingSeconds;
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    const progress = 1 - remaining / session.totalSeconds;

    return (
      <View style={styles.playingContainer}>
        {/* Timer circle */}
        <View style={styles.timerCircle}>
          <Text style={styles.timerText}>
            {mins}:{secs.toString().padStart(2, '0')}
          </Text>
          <Text style={styles.timerLabel}>remaining</Text>
        </View>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>

        <Text style={styles.playingHint}>
          {session.audio.isPlaying ? '🎧 Healing in progress...' : 'Paused'}
        </Text>

        {/* Controls */}
        <View style={styles.playControls}>
          <TouchableOpacity
            style={styles.controlButton}
            onPress={() => session.audio.isPlaying ? session.audio.pause() : session.audio.play()}
          >
            <Text style={styles.controlIcon}>
              {session.audio.isPlaying ? '⏸' : '▶'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlButton, styles.stopButton]}
            onPress={session.endSession}
          >
            <Text style={styles.controlIcon}>⏹</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.skipText}>You can end early — your session will still be saved</Text>
      </View>
    );
  }

  // ─── Step: PAIN AFTER ───
  if (currentSessionStep === 'pain_after') {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.stepTitle}>How Do You Feel?</Text>
          <Text style={styles.stepSubtitle}>Rate your pain after the session</Text>

          {painAfter !== null && (
            <PainSlider value={painAfter} onChange={setPainAfter} label="Pain After Session" />
          )}

          {painAfter === null && (
            <PainSlider value={painBefore ?? 5} onChange={setPainAfter} label="Pain After Session" />
          )}

          {/* Notes input */}
          <Text style={styles.sectionLabel}>Notes (optional)</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="How did the session feel? Any changes?"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={async () => {
              const result = await session.saveSession(notes);
              if (result) {
                setCurrentSessionStep('summary');
              }
            }}
            disabled={session.isSaving || painAfter === null}
          >
            {session.isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Save Session</Text>
            )}
          </TouchableOpacity>

          {session.error && <Text style={styles.errorText}>{session.error}</Text>}
        </View>
      </View>
    );
  }

  // ─── Step: SUMMARY ───
  if (currentSessionStep === 'summary' && session.summary) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <SessionSummary
          sessionNumber={session.summary.sessionNumber}
          painBefore={painBefore ?? 0}
          painAfter={painAfter ?? 0}
          improvement={session.summary.painImprovement}
          improvementPct={session.summary.improvementPct}
          milestone={session.summary.milestone}
          trackName={session.summary.trackName}
        />

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => {
            session.audio.stop();
            resetSession();
            setNotes('');
            onComplete();
          }}
        >
          <Text style={styles.primaryButtonText}>Done</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => {
            session.audio.stop();
            resetSession();
            setNotes('');
            setCurrentSessionStep('select_track');
          }}
        >
          <Text style={styles.secondaryButtonText}>Start Another Session</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // Fallback
  return <View style={styles.container} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: spacing.lg,
  },
  stepTitle: {
    fontSize: fontSize.xxl,
    fontWeight: '800',
    color: colors.navy,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  stepSubtitle: {
    fontSize: fontSize.md,
    color: colors.textMuted,
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: colors.navy,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  durationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  durationButton: {
    paddingHorizontal: spacing.md + 4,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  durationButtonActive: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
  durationText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  durationTextActive: {
    color: '#FFFFFF',
  },
  areaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  areaButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  areaButtonActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  areaText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  areaTextActive: {
    color: '#FFFFFF',
  },
  primaryButton: {
    backgroundColor: colors.teal,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: fontSize.lg,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.5,
  },
  secondaryButton: {
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    color: colors.teal,
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  cancelButton: {
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  cancelButtonText: {
    color: colors.textMuted,
    fontSize: fontSize.md,
  },
  notesInput: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    fontSize: fontSize.md,
    minHeight: 80,
    color: colors.text,
  },
  errorText: {
    color: colors.danger,
    fontSize: fontSize.sm,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  // Playing screen
  playingContainer: {
    flex: 1,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  timerCircle: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 4,
    borderColor: colors.tealLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  timerText: {
    fontSize: 56,
    fontWeight: '300',
    color: '#FFFFFF',
    fontFamily: undefined,
  },
  timerLabel: {
    fontSize: fontSize.sm,
    color: '#FFFFFF',
    opacity: 0.6,
    marginTop: spacing.xs,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 2,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.tealLight,
    borderRadius: 2,
  },
  playingHint: {
    fontSize: fontSize.md,
    color: '#FFFFFF',
    opacity: 0.7,
    marginBottom: spacing.xl,
  },
  playControls: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  controlButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopButton: {
    backgroundColor: 'rgba(192, 57, 43, 0.25)',
  },
  controlIcon: {
    fontSize: 24,
    color: '#FFFFFF',
  },
  skipText: {
    fontSize: fontSize.sm,
    color: '#FFFFFF',
    opacity: 0.4,
    marginTop: spacing.xl,
    textAlign: 'center',
  },
});
