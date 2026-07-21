/**
 * ProgressScreen.tsx — Pain trend charts and progress analytics
 * 
 * Shows 30-day pain trend, weekly buckets, injury area breakdown,
 * session stats, and best session highlight.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { api, PainTrend, ProgressSummary } from '../services/api';
import { colors, spacing, fontSize, borderRadius } from '../theme/colors';
import TrendChart from '../components/TrendChart';
import StatCard from '../components/StatCard';

const TREND_PERIODS = [
  { label: '7 Days', days: 7 },
  { label: '30 Days', days: 30 },
  { label: '90 Days', days: 90 },
];

export default function ProgressScreen() {
  const { userId, isPremium } = useApp();
  const [selectedPeriod, setSelectedPeriod] = useState(30);
  const [trend, setTrend] = useState<PainTrend | null>(null);
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!userId) return;
    try {
      const [t, s] = await Promise.all([
        api.getPainTrend(userId, isPremium ? selectedPeriod : 7),
        api.getProgressSummary(userId),
      ]);
      setTrend(t);
      setSummary(s);
    } catch (e) {
      console.warn('[Progress] Load error:', e);
    }
  }, [userId, selectedPeriod, isPremium]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const trendLabel = (t: string) => {
    switch (t) {
      case 'improving': return '💚 Improving';
      case 'worsening': return '⚠️ Monitor';
      case 'stable': return '➡️ Stable';
      default: return '— Insufficient data';
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.title}>Your Progress</Text>

      {/* Period selector */}
      <View style={styles.periodRow}>
        {TREND_PERIODS.map(p => (
          <TouchableOpacity
            key={p.days}
            style={[
              styles.periodButton,
              selectedPeriod === p.days && styles.periodButtonActive,
            ]}
            onPress={() => !isPremium && p.days > 7 ? null : setSelectedPeriod(p.days)}
            disabled={!isPremium && p.days > 7}
          >
            <Text
              style={[
                styles.periodText,
                selectedPeriod === p.days && styles.periodTextActive,
                !isPremium && p.days > 7 && styles.periodLocked,
              ]}
            >
              {!isPremium && p.days > 7 ? `🔒 ${p.label}` : p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Overall trend status */}
      {trend && (
        <View style={styles.trendBadge}>
          <Text style={styles.trendBadgeText}>{trendLabel(trend.trend)}</Text>
        </View>
      )}

      {/* Summary stats */}
      {summary && (
        <View style={styles.statsRow}>
          <StatCard
            label="Total Sessions"
            value={summary.completedSessions}
            icon="🎧"
            accentColor={colors.teal}
          />
          <View style={styles.gap} />
          <StatCard
            label="Avg Improvement"
            value={summary.avgImprovement > 0 ? `↓${summary.avgImprovement.toFixed(1)}` : '—'}
            subtitle="per session"
            icon="📈"
            accentColor={colors.painLow}
          />
          <View style={styles.gap} />
          <StatCard
            label="Current Streak"
            value={`${summary.currentStreak}d`}
            icon="🔥"
            accentColor={colors.warning}
          />
        </View>
      )}

      {/* Pain trend chart */}
      {trend && trend.dailyAverages.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pain Level Over Time</Text>
          <TrendChart data={trend.dailyAverages} height={200} title="" />
        </View>
      )}

      {/* Weekly buckets */}
      {trend && trend.weeklyBuckets.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Weekly Breakdown</Text>
          {trend.weeklyBuckets.map((w, i) => (
            <View key={i} style={styles.weeklyRow}>
              <Text style={styles.weeklyLabel}>
                {new Date(w.week).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
              </Text>
              <View style={styles.weeklyBarContainer}>
                <View
                  style={[
                    styles.weeklyBar,
                    {
                      width: `${(w.avgPain / 10) * 100}%`,
                      backgroundColor: w.avgPain <= 3 ? colors.painLow : w.avgPain <= 6 ? colors.painMid : colors.painHigh,
                    },
                  ]}
                />
              </View>
              <Text style={styles.weeklyValue}>{w.avgPain.toFixed(1)}</Text>
              <Text style={styles.weeklySessions}>{w.sessions} sessions</Text>
            </View>
          ))}
        </View>
      )}

      {/* Injury area breakdown */}
      {trend && trend.areaBreakdown.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pain by Area</Text>
          {trend.areaBreakdown.map((a, i) => (
            <View key={i} style={styles.areaRow}>
              <Text style={styles.areaName}>{a.area}</Text>
              <Text style={styles.areaAvg}>{a.avgPain.toFixed(1)}/10</Text>
              <Text style={styles.areaEntries}>{a.entries} logs</Text>
            </View>
          ))}
        </View>
      )}

      {/* Best session */}
      {trend?.bestSession && (
        <View style={styles.bestSessionCard}>
          <Text style={styles.bestSessionIcon}>🏆</Text>
          <Text style={styles.bestSessionTitle}>Best Session</Text>
          <Text style={styles.bestSessionDate}>
            {new Date(trend.bestSession.date).toLocaleDateString('en', { month: 'long', day: 'numeric' })}
          </Text>
          <Text style={styles.bestSessionImprovement}>
            Pain dropped from {trend.bestSession.painBefore} to {trend.bestSession.painAfter}
            {'  '}(-{trend.bestSession.improvement} points!)
          </Text>
        </View>
      )}

      {/* Free user notice */}
      {!isPremium && (
        <View style={styles.freeNotice}>
          <Text style={styles.freeNoticeText}>
            🔒 Free plan shows 7-day history. Upgrade to unlock 90-day trends and advanced analytics.
          </Text>
        </View>
      )}

      <View style={{ height: spacing.xxl }} />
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
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  periodRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  periodButton: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  periodButtonActive: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
  periodText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  periodTextActive: {
    color: '#FFFFFF',
  },
  periodLocked: {
    opacity: 0.5,
  },
  trendBadge: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    alignSelf: 'flex-start',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  trendBadgeText: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: colors.navy,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
  },
  gap: {
    width: spacing.sm,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: colors.navy,
    marginBottom: spacing.sm,
  },
  weeklyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  weeklyLabel: {
    width: 70,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  weeklyBarContainer: {
    flex: 1,
    height: 10,
    backgroundColor: colors.divider,
    borderRadius: 5,
    marginHorizontal: spacing.sm,
    overflow: 'hidden',
  },
  weeklyBar: {
    height: '100%',
    borderRadius: 5,
  },
  weeklyValue: {
    width: 36,
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.navy,
    textAlign: 'right',
  },
  weeklySessions: {
    width: 80,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'right',
  },
  areaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  areaName: {
    flex: 1,
    fontSize: fontSize.sm,
    color: colors.text,
    fontWeight: '600',
  },
  areaAvg: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.navy,
    marginRight: spacing.md,
  },
  areaEntries: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  bestSessionCard: {
    backgroundColor: '#FFF9E6',
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFE082',
    marginBottom: spacing.lg,
  },
  bestSessionIcon: {
    fontSize: 40,
    marginBottom: spacing.xs,
  },
  bestSessionTitle: {
    fontSize: fontSize.lg,
    fontWeight: '800',
    color: '#B8860B',
    marginBottom: spacing.xs,
  },
  bestSessionDate: {
    fontSize: fontSize.sm,
    color: '#B8860B',
    opacity: 0.8,
    marginBottom: spacing.sm,
  },
  bestSessionImprovement: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: '#B8860B',
    textAlign: 'center',
  },
  freeNotice: {
    backgroundColor: '#F0F7FF',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#D6EAF8',
  },
  freeNoticeText: {
    fontSize: fontSize.sm,
    color: colors.info,
    textAlign: 'center',
    lineHeight: 20,
  },
});
