/**
 * OnboardingScreen.tsx — First-launch welcome flow
 * 
 * Collects name, explains the app, and prompts for notification permission.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { colors, spacing, fontSize, borderRadius } from '../theme/colors';

interface Props {
  onComplete: () => void;
}

const ONBOARDING_STEPS = [
  {
    emoji: '🎧',
    title: 'Welcome to Active Healing Mind',
    body: 'Use the power of binaural beats to manage pain, reduce stress, and support your body\'s natural healing.',
  },
  {
    emoji: '📊',
    title: 'Track Your Progress',
    body: 'Log your pain levels before and after each session. Watch your trends improve over time with detailed analytics.',
  },
  {
    emoji: '🎵',
    title: 'Five Healing Frequencies',
    body: 'From deep delta waves for pain relief to theta waves for stress relief — find the frequency that works for you.',
  },
];

export default function OnboardingScreen({ onComplete }: Props) {
  const { setUserName, setHasOnboarded } = useApp();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');

  const handleNext = async () => {
    if (step < ONBOARDING_STEPS.length - 1) {
      setStep(step + 1);
    } else {
      // Final step — save name and finish
      if (name.trim()) {
        await setUserName(name.trim());
      }
      await setHasOnboarded(true);
      onComplete();
    }
  };

  const isLastStep = step === ONBOARDING_STEPS.length - 1;
  const current = ONBOARDING_STEPS[step];

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Progress dots */}
        <View style={styles.dots}>
          {ONBOARDING_STEPS.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === step && styles.dotActive]}
            />
          ))}
        </View>

        {/* Content */}
        <Text style={styles.emoji}>{current.emoji}</Text>
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.body}>{current.body}</Text>

        {/* Name input on last step */}
        {isLastStep && (
          <View style={styles.nameSection}>
            <Text style={styles.nameLabel}>What should we call you?</Text>
            <TextInput
              style={styles.nameInput}
              placeholder="Your name"
              value={name}
              onChangeText={setName}
              maxLength={30}
              autoCapitalize="words"
            />
            <Text style={styles.nameHint}>You can change this later in settings</Text>
          </View>
        )}
      </ScrollView>

      {/* Bottom buttons */}
      <View style={styles.bottomBar}>
        {step > 0 && (
          <TouchableOpacity style={styles.backButton} onPress={() => setStep(step - 1)}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.nextButton, step === 0 && { flex: 1 }]}
          onPress={handleNext}
        >
          <Text style={styles.nextText}>
            {isLastStep ? 'Get Started' : 'Continue'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  dotActive: {
    backgroundColor: colors.tealLight,
    width: 24,
    borderRadius: 4,
  },
  emoji: {
    fontSize: 72,
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  body: {
    fontSize: fontSize.md,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.xl,
  },
  nameSection: {
    width: '100%',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  nameLabel: {
    fontSize: fontSize.md,
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  nameInput: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    fontSize: fontSize.md,
    color: '#FFFFFF',
    textAlign: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  nameHint: {
    fontSize: fontSize.xs,
    color: 'rgba(255,255,255,0.4)',
    marginTop: spacing.sm,
  },
  bottomBar: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  backButton: {
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  backText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  nextButton: {
    flex: 1,
    backgroundColor: colors.teal,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: fontSize.lg,
    fontWeight: '700',
  },
});
