/**
 * api.ts — Base44 backend function caller
 * 
 * Wraps all deployed backend functions for Active Healing Mind.
 * Uses fetch against the Base44 function HTTP endpoints.
 */

import { TRACKS } from '../theme/tracks';

// ─── Base44 backend function base URL ───
const BASE_URL = 'https://base44.app/api/apps/6a1b336279a3bc05b2f2196e/functions';

// ─── Types ───
export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  is_premium: boolean;
  completed_sessions: number;
  next_session_number: number;
  days_since_start: number;
  show_upgrade_nudge: boolean;
}

export interface SessionResult {
  success: boolean;
  session_id: string;
  session_number: number;
  pain_improvement: number;
  improvement_pct: number;
  milestone: string | null;
}

export interface PainTrend {
  success: boolean;
  trend: 'improving' | 'worsening' | 'stable' | 'insufficient_data';
  summary: {
    totalLogs: number;
    totalSessions: number;
    avgPainLevel: number | null;
    avgSessionImprovement: number | null;
    bestSessionImprovement: number | null;
  };
  dailyAverages: { date: string; avg: number; min: number; max: number }[];
  weeklyBuckets: { week: string; avgPain: number; sessions: number }[];
  areaBreakdown: { area: string; avgPain: number; entries: number }[];
  bestSession: { date: string; painBefore: number; painAfter: number; improvement: number; beat: string } | null;
}

export interface ProgressSummary {
  success: boolean;
  totalSessions: number;
  completedSessions: number;
  avgPainBefore: number;
  avgPainAfter: number;
  avgImprovement: number;
  latestPain: number | null;
  baselinePain: number | null;
  overallImprovement: number;
  currentStreak: number;
  longestStreak: number;
  sessionsByArea: { area: string; count: number; avgImprovement: number }[];
}

export interface WeeklyStats {
  success: boolean;
  sessionsThisWeek: number;
  avgPainThisWeek: number;
  improvementThisWeek: number;
  bestDay: string | null;
  // ... (function returns more fields)
  [key: string]: any;
}

// ─── Helper: call a backend function ───
async function callFunction(name: string, body: any): Promise<any> {
  try {
    const res = await fetch(`${BASE_URL}/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Function ${name} failed: ${res.status}`);
    }
    return data;
  } catch (error: any) {
    console.error(`[API] ${name} error:`, error);
    throw error;
  }
}

// ─── API methods ───
export const api = {
  // Get user profile + stats
  getUserProfile: (userId: string): Promise<{ success: boolean; profile: UserProfile }> =>
    callFunction('getUserProfile', { user_id: userId }),

  // Complete a session (saves to Session + PainTracking entities)
  completeSession: (params: {
    user_id: string;
    session_number?: number;
    pain_before: number;
    pain_after: number;
    injury_area: string;
    binaural_beat_used: string;
    notes?: string;
  }): Promise<SessionResult> =>
    callFunction('completeSession', params),

  // Get pain trend analysis
  getPainTrend: (userId: string, days: number = 30): Promise<PainTrend> =>
    callFunction('getPainTrend', { user_id: userId, days }),

  // Get progress summary
  getProgressSummary: (userId: string): Promise<ProgressSummary> =>
    callFunction('getProgressSummary', { user_id: userId }),

  // Get weekly stats
  getWeeklyStats: (userId: string): Promise<WeeklyStats> =>
    callFunction('getWeeklyStats', { user_id: userId }),

  // Verify subscription via RevenueCat
  verifySubscription: (userId: string): Promise<{ success: boolean; is_premium: boolean }> =>
    callFunction('verifySubscription', { user_id: userId }),
};

// ─── Entity CRUD via Base44 SDK (for local use) ───
// These use the Base44 SDK client if available, otherwise fall back to REST
export async function fetchSessions(userId: string): Promise<any[]> {
  // In production: const sessions = await Session.filter({ user_id: userId });
  // For now, use the progress summary which contains session data
  return [];
}

export async function fetchPainLogs(userId: string): Promise<any[]> {
  // In production: const logs = await PainTracking.filter({ user_id: userId });
  return [];
}

export function getTrackById(id: string) {
  return TRACKS.find(t => t.id === id) || TRACKS[0];
}
