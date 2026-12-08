import React from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { Tabs } from 'expo-router';
import { AppIcon } from '../../src/components/AppIcon';
import { colors, webFontFamily } from '../../src/theme';

export default function TabLayout() {
  const { width } = useWindowDimensions();
  const compact = width < 360;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          height: 70,
          paddingBottom: 9,
          paddingTop: 8,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 12,
          shadowColor: colors.primaryDark,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.06,
          shadowRadius: 10,
        },
        tabBarLabelStyle: {
          fontSize: compact ? 9 : 10,
          fontWeight: '700',
          fontFamily: Platform.OS === 'web' ? webFontFamily : undefined,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarIcon: ({ color, size }) => <AppIcon name="home" color={typeof color === 'string' ? color : colors.primary} size={size} />,
        }}
      />
      <Tabs.Screen
        name="tontines"
        options={{
          title: 'Tontines',
          tabBarIcon: ({ color, size }) => <AppIcon name="groups" color={typeof color === 'string' ? color : colors.primary} size={size} />,
        }}
      />
      <Tabs.Screen
        name="contributions"
        options={{
          title: 'Cotisations',
          tabBarLabel: compact ? 'Cotis.' : 'Cotisations',
          tabBarAccessibilityLabel: 'Cotisations',
          tabBarIcon: ({ color, size }) => <AppIcon name="wallet" color={typeof color === 'string' ? color : colors.primary} size={size} />,
        }}
      />
      <Tabs.Screen
        name="payouts"
        options={{
          title: 'Distributions',
          tabBarLabel: compact ? 'Distrib.' : 'Distributions',
          tabBarAccessibilityLabel: 'Distributions',
          tabBarIcon: ({ color, size }) => <AppIcon name="swap" color={typeof color === 'string' ? color : colors.primary} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, size }) => <AppIcon name="person" color={typeof color === 'string' ? color : colors.primary} size={size} />,
        }}
      />
    </Tabs>
  );
}
