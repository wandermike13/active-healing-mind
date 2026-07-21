/**
 * SessionSummary.tsx — Post-session result card
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, fontSize, borderRadius } from '../theme/colors';

interface Props {
  sessionNumber: number;
  painBefore: number;
  painAfter: number;
  improvement: number;
  improvementPct: number;
  milestone: string | null;
  trackName: string;
}

export default function SessionSummary({
  sessionNumber,
  painBefore,
  painAfter,
  improvement,
  improvementPct,
  milestone,
  trackName,
}: Props) {
  const isImprovement = improvement > 0;
  const isNoChange = improvement === 0;

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>
        {isImprovement ? '🎉' : isNoChange ? '💙' : '🤗'}
      </Text>

      <Text style={styles.title}>Session #{sessionNumber} Complete</Text>
      <Text style={styles.trackName}>with {trackName}</Text>

      {/* Before / After comparison */}
      <View style={styles.comparison}>
        <View style={styles.compareItem}>
          <Text style={styles.compareLabel}>Before</Text>
          <Text style={[styles.compareValue, { color: colors.painHigh }]}>{painBefore}</Text>
        </View>

        <Text style={styles.arrow}>→</Text>

        <View style={styles.compareItem}>
          <Text style={styles.compareLabel}>After</Text>
          <Text style={[styles.compareValue, { color: colors.painLow }]}>{painAfter}</Text>
        </View>
      </View>

      {/* Improvement badge */}
      {isImprovement ? (
        <View style={styles.improvementBadge}>
          <Text style={styles.improvementText}>
            ↓ {improvement} point{improvement !== 1 ? 's' : ''} ({improvementPct}% better)
          </Text>
        </View>
      ) : isNoChange ? (
        <View style={styles.neutralBadge}>
          <Text style={styles.neutralText}>Pain level stable — consistency is key</Text>
        </View>
      ) : (
        <View style={styles.neutralBadge}>
          <Text style={styles.neutralText}>Pain increased slightly — be gentle with yourself</Text>
        </View>
      )}

      {/* Milestone */}
      {milestone && (
        <View style={styles.milestone}>
          <Text style={styles.milestoneText}>🏆 {milestone}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emoji: {
    fontSize: 56,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: '800',
    color: colors.navy,
    marginBottom: spacing.xs,
  },
  trackName: {
    fontSize: fontSize.md,
    color: colors.textMuted,
    marginBottom: spacing.xl,
  },
  comparison: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  compareItem: {
    alignItems: 'center',
  },
  compareLabel: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  compareValue: {
    fontSize: 48,
    fontWeight: '800',
  },
  arrow: {
    fontSize: fontSize.xl,
    color: colors.textMuted,
  },
  improvementBadge: {
    backgroundColor: colors.painLow,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  improvementText: {
    color: '#FFFFFF',
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  neutralBadge: {
    backgroundColor: colors.divider,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  neutralText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  milestone: {
    backgroundColor: '#FFF9E6',
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: '#FFE082',
  },
  milestoneText: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: '#B8860B',
    textAlign: 'center',
  },
});
