/**
 * SettingsScreen.tsx — User settings, profile, notifications, subscription
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { colors, spacing, fontSize, borderRadius } from '../theme/colors';
import { storage } from '../services/storage';
import NotificationPermissionPrompt from '../components/notifications/NotificationPermissionPrompt';

interface Props {
  onGoPaywall: () => void;
}

export default function SettingsScreen({ onGoPaywall }: Props) {
  const {
    userId,
    userName,
    userEmail,
    profile,
    isPremium,
    setUserName,
    refreshProfile,
  } = useApp();

  const [showNotifPrompt, setShowNotifPrompt] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(false);

  const handleNotifToggle = async (value: boolean) => {
    if (value) {
      setShowNotifPrompt(true);
    } else {
      setNotifEnabled(false);
      // In production: call unregisterPushToken
    }
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will remove your session history and pain logs from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await storage.clearAll();
            Alert.alert('Data Cleared', 'Your local data has been removed.');
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Settings</Text>

      {/* Profile section */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Profile</Text>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Name</Text>
          <Text style={styles.rowValue}>{userName || 'Not set'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Email</Text>
          <Text style={styles.rowValue}>{userEmail || 'Not set'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Sessions Completed</Text>
          <Text style={styles.rowValue}>{profile?.completed_sessions ?? 0}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Member Since</Text>
          <Text style={styles.rowValue}>
            {profile?.days_since_start != null
              ? `${profile.days_since_start} days ago`
              : '—'}
          </Text>
        </View>
      </View>

      {/* Subscription section */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Subscription</Text>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Plan</Text>
          <Text style={[styles.rowValue, isPremium && styles.proValue]}>
            {isPremium ? 'Pro ✨' : 'Free'}
          </Text>
        </View>
        {!isPremium && (
          <TouchableOpacity style={styles.upgradeButton} onPress={onGoPaywall}>
            <Text style={styles.upgradeText}>Upgrade to Pro</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Notifications section */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Notifications</Text>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Session Reminders</Text>
          <Switch
            value={notifEnabled}
            onValueChange={handleNotifToggle}
            trackColor={{ false: colors.divider, true: colors.teal }}
            thumbColor={notifEnabled ? '#FFFFFF' : '#FFFFFF'}
          />
        </View>
        <Text style={styles.hint}>
          Gentle weekly reminders to keep your healing practice on track.
        </Text>
      </View>

      {/* About section */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>About</Text>
        <Text style={styles.aboutText}>
          Active Healing Mind uses binaural beats to support pain management and healing.
          Sessions combine targeted audio frequencies with pain tracking to help you
          understand your progress over time.
        </Text>
        <Text style={styles.version}>Version 1.0.0</Text>
      </View>

      {/* Data management */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Data</Text>
        <TouchableOpacity style={styles.dangerButton} onPress={handleClearData}>
          <Text style={styles.dangerText}>Clear Local Data</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: spacing.xxl }} />

      {/* Notification permission modal */}
      {showNotifPrompt && userId && (
        <NotificationPermissionPrompt
          userId={userId}
          UserEntity={null} // Pass Base44 User entity in production
          onComplete={(granted) => {
            setShowNotifPrompt(false);
            setNotifEnabled(granted);
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: spacing.lg,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: '800',
    color: colors.navy,
    marginBottom: spacing.lg,
    marginTop: spacing.sm,
  },
  section: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeader: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  rowLabel: {
    fontSize: fontSize.md,
    color: colors.text,
  },
  rowValue: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  proValue: {
    color: colors.teal,
    fontWeight: '800',
  },
  upgradeButton: {
    backgroundColor: colors.teal,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  upgradeText: {
    color: '#FFFFFF',
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  hint: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  aboutText: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  version: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  dangerButton: {
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: borderRadius.md,
  },
  dangerText: {
    color: colors.danger,
    fontSize: fontSize.md,
    fontWeight: '600',
  },
});
