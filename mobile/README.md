# Active Healing Mind — Mobile App

A binaural beat therapy app for pain management and healing, built with React Native + Expo.

## Features

- **5 binaural beat tracks** — Healing (delta), Relaxation (theta), Focus (alpha), Sleep (delta), Stress Relief (theta)
- **Guided session flow** — Select track → rate pain before → listen (with timer) → rate pain after → save
- **Pain tracking** — 0-10 scale with color-coded visualization
- **Progress analytics** — 7/30/90-day pain trends, weekly breakdowns, injury area analysis, best session highlights
- **Freemium model** — 3 free tracks + 7-day history. Pro ($4.99/mo or $39.99/yr) unlocks all tracks, full history, and ad-free
- **Push notifications** — Gentle weekly session reminders (via Expo notifications)
- **Onboarding** — 3-step welcome flow for new users

## Architecture

```
mobile/
  App.tsx                    ← Root: onboarding gate + tab nav + modals
  app.json                   ← Expo config
  package.json               ← Dependencies
  
  src/
    context/
      AppContext.tsx         ← Global state (user, premium, session)
    
    services/
      api.ts                 ← Base44 backend function calls
      audioService.ts        ← expo-av audio playback wrapper
      storage.ts             ← AsyncStorage persistence
      notificationService.ts ← Push notification registration (pre-existing)
    
    hooks/
      useAudioPlayer.ts      ← Audio playback state hook
      useSession.ts          ← Session lifecycle hook
      usePushNotifications.ts← Push notification hook (pre-existing)
    
    screens/
      OnboardingScreen.tsx   ← 3-step welcome flow
      HomeScreen.tsx         ← Dashboard: stats, start session, mini trend
      SessionFlowScreen.tsx  ← Multi-step: track → pain → play → pain → summary
      ProgressScreen.tsx     ← Charts: trend, weekly, area breakdown
      SettingsScreen.tsx     ← Profile, subscription, notifications, data
      PaywallScreen.tsx      ← Monthly/yearly subscription options
    
    components/
      PainSlider.tsx         ← 0-10 pain level selector
      TrackCard.tsx          ← Binaural beat track selector
      StatCard.tsx           ← Quick stat display
      TrendChart.tsx         ← Pure RN line chart (no chart library)
      SessionSummary.tsx     ← Post-session result card
      AdBanner.tsx           ← Ad placeholder for free users
      notifications/
        NotificationPermissionPrompt.tsx  ← Pre-ask notification modal
    
    navigation/
      TabNavigator.tsx       ← Bottom tabs: Home, Progress, Settings
    
    theme/
      colors.ts              ← Brand palette + spacing + typography
      tracks.ts              ← Binaural beat track definitions, durations, areas
```

## Backend

All backend functions are deployed on Base44 and called via HTTP:

| Function | Purpose |
|----------|---------|
| `getUserProfile` | Returns user info, session count, upgrade nudge |
| `completeSession` | Saves session + pain log, returns improvement + milestones |
| `getPainTrend` | 7/30/90-day trend analysis with daily averages, weekly buckets, area breakdown |
| `getProgressSummary` | Overall stats: streaks, avg improvement, sessions by area |
| `getWeeklyStats` | Current week summary |
| `verifySubscription` | RevenueCat entitlement check |
| `sendPushNotification` | Push notification delivery |
| `sendWeeklyTranscript` | Weekly email summary |

## Setup Instructions

### 1. Create Expo project
```bash
npx create-expo-app active-healing-mind --template blank-typescript
cd active-healing-mind
```

### 2. Copy source files
Copy the contents of `mobile/src/`, `mobile/App.tsx`, `mobile/app.json`, and `mobile/package.json` into your new project.

### 3. Install dependencies
```bash
npx expo install expo-av expo-notifications expo-device expo-constants
npm install @react-navigation/native @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context @react-native-async-storage/async-storage
npm install react-native-purchases  # RevenueCat SDK
```

### 4. Configure RevenueCat
1. Create account at revenuecat.com
2. Create app (iOS + Android)
3. Add products: `ahm_pro_monthly` ($4.99/mo), `ahm_pro_yearly` ($39.99/yr)
4. Create entitlement: `ahm_pro` linked to both products
5. Get API keys → update `app.json` extra fields
6. Uncomment RevenueCat SDK calls in `PaywallScreen.tsx`

### 5. Configure store products
- **App Store Connect**: Create auto-renewable subscription group with monthly + yearly
- **Google Play Console**: Create two subscription products

### 6. Add app assets
- App icon (1024x1024) → `assets/icon.png`
- Splash screen image → `assets/splash.png`
- Adaptive icon foreground → `assets/adaptive-icon.png`

### 7. Run the app
```bash
npx expo start    # Scan QR with Expo Go (development)
npx expo run:ios  # Run in iOS simulator
npx expo run:android  # Run in Android emulator
```

### 8. Build for production
```bash
eas build --platform ios    # Requires Apple Developer account
eas build --platform android  # Requires Google Play Developer account
```

## Brand Colors

| Color | Hex | Usage |
|-------|-----|-------|
| Navy | #1B4F72 | Headers, titles, onboarding bg |
| Teal | #1B7A8A | Primary actions, accents |
| Pain Low | #27AE60 | 0-3 pain levels (good) |
| Pain Mid | #F39C12 | 4-6 pain levels (moderate) |
| Pain High | #C0392B | 7-10 pain levels (severe) |

## Tech Stack

- React Native 0.74 + Expo SDK 51
- TypeScript
- expo-av for audio playback
- AsyncStorage for local persistence
- Expo Notifications for push
- RevenueCat for IAP
- Base44 backend (deployed functions + entities)
