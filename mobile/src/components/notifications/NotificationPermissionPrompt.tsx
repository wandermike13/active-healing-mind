/**
 * NotificationPermissionPrompt.tsx
 * Active Healing Mind — UI component for requesting notification permission
 *
 * Shows a friendly in-app prompt BEFORE triggering the OS permission dialog.
 * This "pre-ask" dramatically improves opt-in rates because users understand
 * WHY you're asking before the system dialog appears.
 *
 * Usage:
 *   <NotificationPermissionPrompt
 *     userId={currentUser.id}
 *     UserEntity={User}
 *     onComplete={(granted) => console.log('granted:', granted)}
 *   />
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { usePushNotifications } from '../../hooks/usePushNotifications';

interface Props {
  userId: string;
  UserEntity: any;
  onComplete?: (granted: boolean) => void;
  visible?: boolean;
}

export default function NotificationPermissionPrompt({
  userId,
  UserEntity,
  onComplete,
  visible = true,
}: Props) {
  const [isVisible, setIsVisible] = useState(visible);
  const { isLoading, error, register } = usePushNotifications(userId, UserEntity);

  const handleEnable = async () => {
    await register();
    setIsVisible(false);
    onComplete?.(true);
  };

  const handleSkip = () => {
    setIsVisible(false);
    onComplete?.(false);
  };

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="fade"
      onRequestClose={handleSkip}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Icon */}
          <Text style={styles.icon}>🎧</Text>

          {/* Heading */}
          <Text style={styles.title}>Stay on track with your healing</Text>

          {/* Body */}
          <Text style={styles.body}>
            We'll send you a gentle reminder each week so you never miss a session.
            No spam — just a nudge when it matters.
          </Text>

          {/* Error message */}
          {error ? (
            <Text style={styles.error}>{error}</Text>
          ) : null}

          {/* Enable button */}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleEnable}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Enable Reminders</Text>
            )}
          </TouchableOpacity>

          {/* Skip */}
          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleSkip}
            disabled={isLoading}
          >
            <Text style={styles.skipButtonText}>Not now</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ─── Styles (matching Active Healing Mind brand palette) ───
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  icon: {
    fontSize: 48,
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1B4F72',   // deep navy
    textAlign: 'center',
    marginBottom: 12,
  },
  body: {
    fontSize: 15,
    color: '#4A4A4A',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  error: {
    fontSize: 13,
    color: '#C0392B',
    textAlign: 'center',
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: '#1B7A8A',  // teal
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  skipButton: {
    paddingVertical: 8,
  },
  skipButtonText: {
    color: '#999999',
    fontSize: 14,
  },
});
