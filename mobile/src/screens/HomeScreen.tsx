/**
 * HomeScreen.tsx — Dashboard / home screen
 * 
 * Shows greeting, quick stats, start session button, recent pain trend.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { api, PainTrend } from '../services/api';
import { colors, spacing, fontSize, borderRadius } from '../theme/colors';
import StatCard from '../components/StatCard';
import AdBanner from '../components/AdBanner';
import TrendChart from '../components/TrendChart';

interface Props {
  onStartSession: () => void;
  onGoPaywall: () => void;
  onGoProgress: () => void;
}

export default function HomeScreen({ onStartSession, onGoPaywall, onGoProgress }: Props) {
  const { userId, userName, profile, isPremium, refreshProfile } = useApp();
  const [trend, setTrend] = useState<PainTrend | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!userId) return;
    try {
      const t = await api.getPainTrend(userId, 14); // last 2 weeks for home view
      setTrend(t);
    } catch (e) {
      console.warn('[Home] Could not load trend:', e);
    }
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshProfile(), loadData()]);
    setRefreshing(false);
  }, [refreshProfile, loadData]);

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Greeting */}
      <Text style={styles.greeting}>{greeting}</Text>
      <Text style={styles.userName}>{userName || 'there'} 👋</Text>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <StatCard
          label="Sessions"
          value={profile?.completed_sessions ?? 0}
          icon="🎧"
          accentColor={colors.teal}
        />
        <View style={styles.gap} />
        <StatCard
          label="Days"
          value={profile?.days_since_start ?? 0}
          icon="📅"
          accentColor={colors.navy}
        />
        <View style={styles.gap} />
        <StatCard
          label="Trend"
          value={
            trend?.trend === 'improving' ? '↓' :
            trend?.trend === 'worsening' ? '↑' :
            trend?.trend === 'stable' ? '→' : '—'
          }
          subtitle={
            trend?.trend === 'improving' ? 'Improving' :
            trend?.trend === 'worsening' ? 'Monitor' :
            trend?.trend === 'stable' ? 'Stable' : 'No data'
          }
          icon={
            trend?.trend === 'improving' ? '💚' :
            trend?.trend === 'worsening' ? '⚠️' :
            trend?.trend === 'stable' ? '➡️' : '📊'
          }
          accentColor={
            trend?.trend === 'improving' ? colors.painLow :
            trend?.trend === 'worsening' ? colors.painHigh :
            colors.textMuted
          }
        />
      </View>

      {/* Upgrade nudge */}
      {profile?.show_upgrade_nudge && !isPremium && (
        <TouchableOpacity style={styles.nudgeCard} onPress={onGoPaywall}>
          <Text style={styles.nudgeIcon}>✨</Text>
          <View style={styles.nudgeContent}>
            <Text style={styles.nudgeTitle}>Unlock All Tracks</Text>
            <Text style={styles.nudgeBody}>
              Get Sleep & Stress Relief tracks, full pain history, and ad-free sessions.
            </Text>
          </View>
          <Text style={styles.nudgeArrow}>›</Text>
        </TouchableOpacity>
      )}

      {/* Start session CTA */}
      <TouchableOpacity style={styles.startButton} onPress={onStartSession} activeOpacity={0.85}>
        <Text style={styles.startIcon}>▶</Text>
        <Text style={styles.startText}>Start Healing Session</Text>
      </TouchableOpacity>

      {/* Mini trend chart */}
      {trend && trend.dailyAverages.length > 0 && (
        <View style={styles.chartSection}>
          <View style={styles.chartHeader}>
            <Text style={styles.sectionTitle}>Last 14 Days</Text>
            <TouchableOpacity onPress={onGoProgress}>
              <Text style={styles.seeAll}>View Progress ›</Text>
            </TouchableOpacity>
          </View>
          <TrendChart data={trend.dailyAverages.slice(-14)} height={140} title="" />
        </View>
      )}

      {/* Ad banner for free users */}
      {!isPremium && <AdBanner onPressUpgrade={onGoPaywall} />}

      <View style={{ height: spacing.xl }} />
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
  greeting: {
    fontSize: fontSize.md,
    color: colors.textMuted,
    marginTop: spacing.sm,
  },
  userName: {
    fontSize: fontSize.xxl,
    fontWeight: '800',
    color: colors.navy,
    marginBottom: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
  },
  gap: {
    width: spacing.sm,
  },
  nudgeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F6F3',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: '#ABE3D8',
  },
  nudgeIcon: {
    fontSize: 28,
    marginRight: spacing.md,
  },
  nudgeContent: {
    flex: 1,
  },
  nudgeTitle: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: colors.tealDark,
    marginBottom: 2,
  },
  nudgeBody: {
    fontSize: fontSize.sm,
    color: colors.tealDark,
    opacity: 0.8,
  },
  nudgeArrow: {
    fontSize: 24,
    color: colors.teal,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.teal,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.lg + 2,
    marginBottom: spacing.lg,
    shadowColor: colors.teal,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  startIcon: {
    fontSize: 18,
    color: '#FFFFFF',
    marginRight: spacing.sm,
  },
  startText: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  chartSection: {
    marginBottom: spacing.md,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: colors.navy,
  },
  seeAll: {
    fontSize: fontSize.sm,
    color: colors.teal,
    fontWeight: '600',
  },
});
