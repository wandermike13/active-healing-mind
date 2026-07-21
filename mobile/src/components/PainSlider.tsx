/**
 * PainSlider.tsx — 0-10 pain level selector with color gradient
 * 
 * Includes light haptic feedback on value change.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, spacing, fontSize, borderRadius } from '../theme/colors';

interface Props {
  value: number;
  onChange: (value: number) => void;
  label?: string;
}

function getPainColor(level: number): string {
  if (level <= 3) return colors.painLow;
  if (level <= 6) return colors.painMid;
  return colors.painHigh;
}

function getPainLabel(level: number): string {
  if (level === 0) return 'No pain';
  if (level <= 2) return 'Mild';
  if (level <= 4) return 'Moderate';
  if (level <= 6) return 'Significant';
  if (level <= 8) return 'Severe';
  return 'Extreme';
}

function lightHaptic() {
  if (Platform.OS !== 'web') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }
}

export default function PainSlider({ value, onChange, label = 'Pain Level' }: Props) {
  const painColor = getPainColor(value);

  const handleChange = (num: number) => {
    if (num !== value) {
      lightHaptic();
      onChange(num);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      {/* Large number display */}
      <View style={styles.numberContainer}>
        <Text style={[styles.number, { color: painColor }]}>{value}</Text>
        <Text style={styles.scaleLabel}>/ 10</Text>
      </View>

      <Text style={[styles.descriptor, { color: painColor }]}>
        {getPainLabel(value)}
      </Text>

      {/* Slider buttons */}
      <View style={styles.scaleContainer}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
          <TouchableOpacity
            key={num}
            style={[
              styles.scaleButton,
              value === num && { backgroundColor: painColor, borderColor: painColor },
            ]}
            onPress={() => handleChange(num)}
            accessible
            accessibilityLabel={`Pain level ${num} out of 10`}
            accessibilityRole="button"
            accessibilityState={{ selected: value === num }}
          >
            <Text
              style={[
                styles.scaleButtonText,
                value === num && { color: '#FFFFFF', fontWeight: '700' },
              ]}
            >
              {num}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Color legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.painLow }]} />
          <Text style={styles.legendText}>0–3 Good</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.painMid }]} />
          <Text style={styles.legendText}>4–6 Moderate</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.painHigh }]} />
          <Text style={styles.legendText}>7–10 Severe</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  label: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.navy,
    marginBottom: spacing.md,
  },
  numberContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: spacing.xs,
  },
  number: {
    fontSize: 72,
    fontWeight: '800',
  },
  scaleLabel: {
    fontSize: fontSize.lg,
    color: colors.textMuted,
    marginLeft: spacing.xs,
  },
  descriptor: {
    fontSize: fontSize.md,
    fontWeight: '600',
    marginBottom: spacing.xl,
  },
  scaleContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  scaleButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scaleButtonText: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  legend: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
});
