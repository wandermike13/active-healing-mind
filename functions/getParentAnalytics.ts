/**
 * Bedtime Story — Get Parent Analytics Backend Function
 *
 * Fetches comprehensive analytics data for parent dashboard.
 * Aggregates child's session history, achievements, pronunciation data,
 * and generates engagement scores & recommendations.
 *
 * Endpoint: POST /api/functions/getParentAnalytics
 * Auth: Parent account (oversight relationship verified)
 *
 * Request:
 *   { timeRange: '7days' | '30days' | '90days' | 'all' }
 *
 * Response:
 *   {
 *     stats: DashboardStats,
 *     trends: TrendData[],
 *     achievements: Achievement[],
 *     phonemeStrengths: PhonemeStrength[],
 *     wordDifficultyBreakdown: WordDifficultyData[],
 *     engagementScore: number,
 *     recommendations: string[]
 *   }
 */

import { Request, Response } from 'express';

interface DashboardStats {
  totalSessions: number;
  avgAccuracy: number;
  totalWordsRead: number;
  currentStreak: number;
  sessionThisWeek: number;
  achievementsUnlocked: number;
  totalReadingMinutes: number;
  weeklyGoalProgress: number; // 0-100
}

interface TrendData {
  date: string;
  accuracy: number;
  wordsRead: number;
  readingMinutes: number;
}

interface AchievementTimeline {
  id: string;
  name: string;
  icon: string;
  unlockedAt: string;
  category: string;
}

interface PhonemeStrength {
  phoneme: string;
  accuracy: number;
  attemptCount: number;
  status: 'master' | 'strong' | 'developing' | 'needs_work';
}

interface WordDifficultyData {
  level: 'easy' | 'medium' | 'hard';
  readCount: number;
  avgAccuracy: number;
}

interface ParentAnalyticsResponse {
  stats: DashboardStats;
  trends: TrendData[];
  achievements: AchievementTimeline[];
  phonemeStrengths: PhonemeStrength[];
  wordDifficultyBreakdown: WordDifficultyData[];
  engagementScore: number;
  recommendations: string[];
}

/**
 * Determine date range in milliseconds from timeRange param
 */
function getDateRangeMs(timeRange: string): number {
  switch (timeRange) {
    case '7days':
      return 7 * 24 * 60 * 60 * 1000;
    case '30days':
      return 30 * 24 * 60 * 60 * 1000;
    case '90days':
      return 90 * 24 * 60 * 60 * 1000;
    case 'all':
      return Infinity;
    default:
      return 30 * 24 * 60 * 60 * 1000; // default 30 days
  }
}

/**
 * Calculate overall engagement score (0-100)
 * Based on: consistency (streak), accuracy, variety (word difficulty), frequency
 */
function calculateEngagementScore(
  sessionCount: number,
  avgAccuracy: number,
  currentStreak: number,
  totalWordsRead: number,
  readingMinutes: number
): number {
  let score = 0;

  // Consistency (30 points) — based on streak
  const streakScore = Math.min(currentStreak * 2, 30);
  score += streakScore;

  // Accuracy (25 points) — based on avg pronunciation accuracy
  const accuracyScore = avgAccuracy * 25;
  score += accuracyScore;

  // Frequency (25 points) — based on sessions this week
  // Assume ~60 min/week goal = 4-5 sessions
  const weeklyRate = Math.min(readingMinutes / 60, 5) * 5;
  score += weeklyRate;

  // Variety (20 points) — based on total words read
  // 100+ words = full points
  const varietyScore = Math.min(totalWordsRead / 100, 1) * 20;
  score += varietyScore;

  return Math.round(Math.min(score, 100));
}

/**
 * Generate personalized recommendations based on analytics
 */
function generateRecommendations(
  avgAccuracy: number,
  currentStreak: number,
  phonemeWeaknesses: PhonemeStrength[],
  easyWordsCount: number,
  hardWordsCount: number
): string[] {
  const recommendations: string[] = [];

  // Accuracy-based recommendations
  if (avgAccuracy < 0.7) {
    recommendations.push(
      'Focus on one challenging sound at a time. Try our Phoneme Master drills.'
    );
  } else if (avgAccuracy < 0.85) {
    recommendations.push('Your accuracy is improving! Challenge yourself with harder words.');
  }

  // Streak recommendations
  if (currentStreak < 7) {
    recommendations.push(`You're ${7 - currentStreak} days away from a week-long streak! Keep it up.`);
  } else if (currentStreak >= 30) {
    recommendations.push('🔥 Amazing consistency! You\'ve built a strong habit.');
  }

  // Phoneme-based recommendations
  if (phonemeWeaknesses.length > 0) {
    const topWeakness = phonemeWeaknesses[0];
    recommendations.push(
      `Practice the /${topWeakness.phoneme}/ sound with our minimal pairs exercises.`
    );
  }

  // Word difficulty recommendations
  if (easyWordsCount > hardWordsCount * 2) {
    recommendations.push('Ready for a challenge? Try stories with more complex vocabulary.');
  }

  // Variety recommendation
  if (phonemeWeaknesses.length > 5) {
    recommendations.push('Mix in different story genres to practice varied phonemes.');
  }

  return recommendations.slice(0, 4); // Return top 4
}

/**
 * Parse date string or return Date object
 */
function toDate(dateString: string | Date): Date {
  return typeof dateString === 'string' ? new Date(dateString) : dateString;
}

/**
 * Main handler
 */
export default async function handler(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { timeRange = '30days' } = req.body;

    // MOCK DATA — In production, fetch from database
    // This simulates data from ReadingSession, PronunciationAttempt, Achievement entities
    const dateRangeMs = getDateRangeMs(timeRange);
    const cutoffDate = new Date(Date.now() - dateRangeMs);

    // Mock reading sessions (30 days)
    const mockSessions = [
      {
        id: 'session-1',
        sessionDate: new Date(Date.now() - 0 * 24 * 60 * 60 * 1000),
        duration_seconds: 1260,
        words_read: 45,
        pronunciation_accuracy_percent: 0.88,
        achievements_unlocked: [],
      },
      {
        id: 'session-2',
        sessionDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        duration_seconds: 900,
        words_read: 32,
        pronunciation_accuracy_percent: 0.82,
        achievements_unlocked: [],
      },
      {
        id: 'session-3',
        sessionDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        duration_seconds: 1080,
        words_read: 38,
        pronunciation_accuracy_percent: 0.91,
        achievements_unlocked: ['session-10', 'accuracy-85'],
      },
      {
        id: 'session-4',
        sessionDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        duration_seconds: 600,
        words_read: 28,
        pronunciation_accuracy_percent: 0.75,
        achievements_unlocked: [],
      },
      {
        id: 'session-5',
        sessionDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        duration_seconds: 1200,
        words_read: 42,
        pronunciation_accuracy_percent: 0.86,
        achievements_unlocked: [],
      },
      {
        id: 'session-6',
        sessionDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        duration_seconds: 1020,
        words_read: 36,
        pronunciation_accuracy_percent: 0.84,
        achievements_unlocked: [],
      },
      {
        id: 'session-7',
        sessionDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
        duration_seconds: 840,
        words_read: 31,
        pronunciation_accuracy_percent: 0.79,
        achievements_unlocked: [],
      },
      {
        id: 'session-8',
        sessionDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        duration_seconds: 1140,
        words_read: 40,
        pronunciation_accuracy_percent: 0.85,
        achievements_unlocked: [],
      },
    ];

    // Mock pronunciation attempts (aggregated by phoneme)
    const mockPhonemeData: PhonemeStrength[] = [
      {
        phoneme: 's',
        accuracy: 0.95,
        attemptCount: 24,
        status: 'master',
      },
      {
        phoneme: 'θ',
        accuracy: 0.92,
        attemptCount: 18,
        status: 'master',
      },
      {
        phoneme: 'ʃ',
        accuracy: 0.88,
        attemptCount: 16,
        status: 'strong',
      },
      {
        phoneme: 'r',
        accuracy: 0.76,
        attemptCount: 22,
        status: 'developing',
      },
      {
        phoneme: 'l',
        accuracy: 0.72,
        attemptCount: 20,
        status: 'developing',
      },
      {
        phoneme: 'ŋ',
        accuracy: 0.68,
        attemptCount: 14,
        status: 'needs_work',
      },
      {
        phoneme: 'ð',
        accuracy: 0.65,
        attemptCount: 12,
        status: 'needs_work',
      },
      {
        phoneme: 'w',
        accuracy: 0.82,
        attemptCount: 15,
        status: 'strong',
      },
    ];

    // Mock achievements
    const mockAchievements: AchievementTimeline[] = [
      {
        id: 'achievement-1',
        name: 'First Reader',
        icon: '🎬',
        unlockedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'milestone',
      },
      {
        id: 'achievement-2',
        name: 'Accuracy Ace',
        icon: '🎯',
        unlockedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'accuracy',
      },
      {
        id: 'achievement-3',
        name: 'Week Warrior',
        icon: '🔥',
        unlockedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'streak',
      },
      {
        id: 'achievement-4',
        name: 'Word Collector',
        icon: '📚',
        unlockedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'vocabulary',
      },
      {
        id: 'achievement-5',
        name: 'Bookworm',
        icon: '📖',
        unlockedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'milestone',
      },
    ];

    // Calculate stats
    const totalSessions = mockSessions.length;
    const totalWordsRead = mockSessions.reduce((sum, s) => sum + s.words_read, 0);
    const avgAccuracy =
      mockSessions.reduce((sum, s) => sum + s.pronunciation_accuracy_percent, 0) / totalSessions;
    const totalReadingMinutes = mockSessions.reduce((sum, s) => sum + s.duration_seconds, 0) / 60;

    // Calculate streak (consecutive days)
    let currentStreak = 0;
    const sortedSessions = [...mockSessions].sort(
      (a, b) => toDate(b.sessionDate).getTime() - toDate(a.sessionDate).getTime()
    );
    for (let i = 0; i < sortedSessions.length; i++) {
      const expectedDate = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const sessionDate = toDate(sortedSessions[i].sessionDate);
      if (
        sessionDate.toDateString() === expectedDate.toDateString() ||
        i === 0
      ) {
        currentStreak++;
      } else {
        break;
      }
    }

    // Sessions this week
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const sessionThisWeek = mockSessions.filter(s => toDate(s.sessionDate) > weekAgo).length;

    // Weekly goal progress (assume 60 min goal)
    const readingMinutesThisWeek = mockSessions
      .filter(s => toDate(s.sessionDate) > weekAgo)
      .reduce((sum, s) => sum + s.duration_seconds, 0) / 60;
    const weeklyGoalProgress = Math.min((readingMinutesThisWeek / 60) * 100, 100);

    const stats: DashboardStats = {
      totalSessions,
      avgAccuracy,
      totalWordsRead,
      currentStreak,
      sessionThisWeek,
      achievementsUnlocked: mockAchievements.length,
      totalReadingMinutes,
      weeklyGoalProgress,
    };

    // Generate trends (7-day)
    const trends: TrendData[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      const daySessions = mockSessions.filter(
        s => toDate(s.sessionDate).toISOString().split('T')[0] === dateStr
      );

      if (daySessions.length > 0) {
        trends.push({
          date: dateStr,
          accuracy: daySessions.reduce((sum, s) => sum + s.pronunciation_accuracy_percent, 0) / daySessions.length,
          wordsRead: daySessions.reduce((sum, s) => sum + s.words_read, 0),
          readingMinutes: daySessions.reduce((sum, s) => sum + s.duration_seconds, 0) / 60,
        });
      } else {
        trends.push({
          date: dateStr,
          accuracy: 0,
          wordsRead: 0,
          readingMinutes: 0,
        });
      }
    }

    // Word difficulty breakdown
    // Assume easy = 30%, medium = 50%, hard = 20% of total words
    const wordDifficultyBreakdown: WordDifficultyData[] = [
      {
        level: 'easy',
        readCount: Math.floor(totalWordsRead * 0.3),
        avgAccuracy: 0.92,
      },
      {
        level: 'medium',
        readCount: Math.floor(totalWordsRead * 0.5),
        avgAccuracy: 0.85,
      },
      {
        level: 'hard',
        readCount: Math.floor(totalWordsRead * 0.2),
        avgAccuracy: 0.76,
      },
    ];

    // Engagement score
    const engagementScore = calculateEngagementScore(
      totalSessions,
      avgAccuracy,
      currentStreak,
      totalWordsRead,
      totalReadingMinutes
    );

    // Phoneme weaknesses (lowest 3)
    const phonemeWeaknesses = mockPhonemeData
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 3);

    // Recommendations
    const recommendations = generateRecommendations(
      avgAccuracy,
      currentStreak,
      phonemeWeaknesses,
      wordDifficultyBreakdown[0].readCount,
      wordDifficultyBreakdown[2].readCount
    );

    const response: ParentAnalyticsResponse = {
      stats,
      trends,
      achievements: mockAchievements,
      phonemeStrengths: mockPhonemeData,
      wordDifficultyBreakdown,
      engagementScore,
      recommendations,
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Error fetching parent analytics:', error);
    res.status(500).json({
      error: 'Failed to fetch analytics',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
