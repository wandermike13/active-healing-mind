/**
 * TrackCard.tsx — Binaural beat track selection card
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing, fontSize, borderRadius } from '../theme/colors';
import { BinauralTrack } from '../theme/tracks';

interface Props {
  track: BinauralTrack;
  isSelected: boolean;
  isLocked: boolean;     // pro track, user not premium
  onPress: () => void;
}

export default function TrackCard({ track, isSelected, isLocked, onPress }: Props) {
  return (
    <TouchableOpacity
      style={[
        styles.card,
        isSelected && { borderColor: track.color, borderWidth: 2 },
        isLocked && styles.locked,
      ]}
      onPress={onPress}
      disabled={isLocked}
      activeOpacity={0.7}
    >
      {/* Icon circle */}
      <View style={[styles.iconCircle, { backgroundColor: track.color }]}>
        <Text style={styles.icon}>{track.icon}</Text>
        {isLocked && <Text style={styles.lockBadge}>🔒</Text>}
      </View>

      {/* Track info */}
      <View style={styles.info}>
        <Text style={styles.name}>{track.name}</Text>
        <Text style={styles.frequency}>{track.frequency}</Text>
        <Text style={styles.purpose}>{track.purpose}</Text>
      </View>

      {/* Selection indicator */}
      {isSelected && !isLocked && (
        <View style={[styles.checkmark, { backgroundColor: track.color }]}>
          <Text style={styles.checkmarkText}>✓</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  locked: {
    opacity: 0.55,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  icon: {
    fontSize: 24,
  },
  lockBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    width: 20,
    height: 20,
    textAlign: 'center',
    lineHeight: 20,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  frequency: {
    fontSize: fontSize.sm,
    color: colors.teal,
    fontWeight: '600',
    marginBottom: 2,
  },
  purpose: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  checkmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmarkText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
