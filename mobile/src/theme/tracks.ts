/**
 * Active Healing Mind — Binaural Beat Track Definitions
 * Audio files are hosted on Base44 CDN (see .agents/memory/binaural_beats.md)
 */

export interface BinauralTrack {
  id: string;
  name: string;
  frequency: string;
  purpose: string;
  description: string;
  url: string;
  color: string;
  isFree: boolean;
  icon: string;
}

export const TRACKS: BinauralTrack[] = [
  {
    id: 'healing_delta_2hz',
    name: 'Healing',
    frequency: 'Delta 2Hz',
    purpose: 'Pain relief & deep healing',
    description: 'Deep delta waves that promote cellular repair and pain reduction. Best for targeted healing sessions.',
    url: 'https://base44.app/api/apps/6a1b336279a3bc05b2f2196e/files/mp/public/6a1b336279a3bc05b2f2196e/4373ba420_healing_delta_2hz.wav',
    color: '#1B7A8A',
    isFree: true,
    icon: '💚',
  },
  {
    id: 'relaxation_theta_6hz',
    name: 'Relaxation',
    frequency: 'Theta 6Hz',
    purpose: 'Anxiety relief & calm',
    description: 'Theta waves that ease anxiety and promote a state of deep relaxation. Ideal for stress-filled days.',
    url: 'https://base44.app/api/apps/6a1b336279a3bc05b2f2196e/files/mp/public/6a1b336279a3bc05b2f2196e/5b72a76fb_relaxation_theta_6hz.wav',
    color: '#2980B9',
    isFree: true,
    icon: '🌊',
  },
  {
    id: 'focus_alpha_10hz',
    name: 'Focus',
    frequency: 'Alpha 10Hz',
    purpose: 'Calm alertness',
    description: 'Alpha waves for a relaxed but alert state. Great for meditation or light work alongside healing.',
    url: 'https://base44.app/api/apps/6a1b336279a3bc05b2f2196e/files/mp/public/6a1b336279a3bc05b2f2196e/9894e1631_focus_alpha_10hz.wav',
    color: '#8E44AD',
    isFree: true,
    icon: '🎯',
  },
  {
    id: 'sleep_delta_1hz',
    name: 'Sleep',
    frequency: 'Delta 1Hz',
    purpose: 'Deep rest',
    description: 'Ultra-low delta waves for deep, restorative sleep. Use before bed or during rest sessions.',
    url: 'https://base44.app/api/apps/6a1b336279a3bc05b2f2196e/files/mp/public/6a1b336279a3bc05b2f2196e/b8c464de8_sleep_delta_1hz.wav',
    color: '#2C3E50',
    isFree: false,
    icon: '🌙',
  },
  {
    id: 'stress_theta_4hz',
    name: 'Stress Relief',
    frequency: 'Theta 4Hz',
    purpose: 'Deep meditation',
    description: 'Low theta waves for deep meditation and stress release. Perfect for emotional reset sessions.',
    url: 'https://base44.app/api/apps/6a1b336279a3bc05b2f2196e/files/mp/public/6a1b336279a3bc05b2f2196e/701145a0d_stress_theta_4hz.wav',
    color: '#E67E22',
    isFree: false,
    icon: '🔥',
  },
];

export const FREE_TRACK_IDS = TRACKS.filter(t => t.isFree).map(t => t.id);
export const PRO_TRACK_IDS = TRACKS.filter(t => !t.isFree).map(t => t.id);

// Session durations in minutes
export const SESSION_DURATIONS = [
  { label: '5 min', value: 5 },
  { label: '10 min', value: 10 },
  { label: '15 min', value: 15 },
  { label: '20 min', value: 20 },
  { label: '30 min', value: 30 },
];

// Common injury areas
export const INJURY_AREAS = [
  'Lower Back',
  'Neck',
  'Shoulders',
  'Knees',
  'Hips',
  'Head / Migraine',
  'Joints (General)',
  'Full Body',
  'Other',
];
