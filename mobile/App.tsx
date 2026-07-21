/**
 * App.tsx — Root component for Active Healing Mind
 * 
 * Manages:
 *   - Error boundary (crash protection)
 *   - App provider (global state)
 *   - Onboarding gate (first launch)
 *   - Tab navigation (Home / Progress / Settings)
 *   - Session flow modal
 *   - Paywall modal
 *   - Notification setup
 */

import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppProvider, useApp } from './src/context/AppContext';
import { colors } from './src/theme/colors';
import { storage } from './src/services/storage';
import ErrorBoundary from './src/components/ErrorBoundary';

import OnboardingScreen from './src/screens/OnboardingScreen';
import TabNavigator from './src/navigation/TabNavigator';
import SessionFlowScreen from './src/screens/SessionFlowScreen';
import PaywallScreen from './src/screens/PaywallScreen';

function AppInner() {
  const { isLoading, hasOnboarded, setHasOnboarded } = useApp();
  const [showSession, setShowSession] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);

  // ─── Loading state ───
  if (isLoading) {
    return null; // Or a splash/loading screen
  }

  // ─── Onboarding gate ───
  if (!hasOnboarded) {
    return (
      <OnboardingScreen onComplete={() => setHasOnboarded(true)} />
    );
  }

  // ─── Main app ───
  return (
    <>
      <TabNavigator
        onStartSession={() => setShowSession(true)}
        onGoPaywall={() => setShowPaywall(true)}
      />

      {/* Session flow modal */}
      {showSession && (
        <SessionFlowScreen
          onComplete={() => setShowSession(false)}
          onCancel={() => setShowSession(false)}
          onGoPaywall={() => {
            setShowSession(false);
            setShowPaywall(true);
          }}
        />
      )}

      {/* Paywall modal */}
      {showPaywall && (
        <PaywallScreen onClose={() => setShowPaywall(false)} />
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          <NavigationContainer>
            <StatusBar style="light" />
            <AppInner />
          </NavigationContainer>
        </AppProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
