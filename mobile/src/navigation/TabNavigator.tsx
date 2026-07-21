/**
 * TabNavigator.tsx — Bottom tab navigation
 * 
 * Three tabs: Home, Progress, Settings
 * Session flow and paywall are shown as modal overlays.
 */

import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import HomeScreen from '../screens/HomeScreen';
import ProgressScreen from '../screens/ProgressScreen';
import SettingsScreen from '../screens/SettingsScreen';

export type RootTabParamList = {
  Home: undefined;
  Progress: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

interface Props {
  onStartSession: () => void;
  onGoPaywall: () => void;
}

export default function TabNavigator({ onStartSession, onGoPaywall }: Props) {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingBottom: 4,
          paddingTop: 6,
          height: 58,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" color={color} size={size} />
          ),
          tabBarLabel: 'Home',
        }}
      >
        {() => (
          <HomeScreen
            onStartSession={onStartSession}
            onGoPaywall={onGoPaywall}
            onGoProgress={() => {}}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="Progress"
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="trending-up" color={color} size={size} />
          ),
          tabBarLabel: 'Progress',
        }}
      >
        {() => <ProgressScreen />}
      </Tab.Screen>

      <Tab.Screen
        name="Settings"
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings" color={color} size={size} />
          ),
          tabBarLabel: 'Settings',
        }}
      >
        {() => <SettingsScreen onGoPaywall={onGoPaywall} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}
