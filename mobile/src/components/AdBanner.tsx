/**
 * AdBanner.tsx — Ad placeholder for free users
 * 
 * In production: integrate AdMob or Meta Audience Network.
 * For now: shows a non-intrusive upgrade prompt.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing, fontSize, borderRadius } from '../theme/colors';

interface Props {
  onPressUpgrade?: () => void;
}

export default function AdBanner({ onPressUpgrade }: Props) {
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPressUpgrade}
      activeOpacity={0.8}
    >
      <View style={styles.leftSection}>
        <Text style={styles.adLabel}>Ad</Text>
        <Text style={styles.adText}>
          Unlock all tracks & remove ads
        </Text>
      </View>
      <View style={styles.upgradeButton}>
        <Text style={styles.upgradeText}>Go Pro</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  leftSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  adLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.textMuted,
    backgroundColor: colors.divider,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
    overflow: 'hidden',
  },
  adText: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  upgradeButton: {
    backgroundColor: colors.teal,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  upgradeText: {
    color: '#FFFFFF',
    fontSize: fontSize.sm,
    fontWeight: '700',
  },
});
