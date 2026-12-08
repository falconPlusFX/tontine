import React from 'react';
import { StyleProp, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export type AppIconName =
  | 'home'
  | 'groups'
  | 'wallet'
  | 'payments'
  | 'swap'
  | 'person'
  | 'personAdd'
  | 'sparkles'
  | 'check'
  | 'radio'
  | 'savings'
  | 'calendar'
  | 'arrowBack'
  | 'chevronRight'
  | 'notifications'
  | 'security'
  | 'language'
  | 'phone'
  | 'logout';

const nativeNames: Record<AppIconName, React.ComponentProps<typeof Ionicons>['name']> = {
  home: 'home-outline',
  groups: 'people-outline',
  wallet: 'wallet-outline',
  payments: 'card-outline',
  swap: 'swap-horizontal-outline',
  person: 'person-outline',
  personAdd: 'person-add-outline',
  sparkles: 'sparkles-outline',
  check: 'checkmark-circle',
  radio: 'ellipse-outline',
  savings: 'wallet-outline',
  calendar: 'calendar-outline',
  arrowBack: 'arrow-back',
  chevronRight: 'chevron-forward',
  notifications: 'notifications-outline',
  security: 'shield-checkmark-outline',
  language: 'globe-outline',
  phone: 'phone-portrait-outline',
  logout: 'log-out-outline',
};

export function AppIcon({
  name,
  size = 22,
  color = '#176B55',
  style,
}: {
  name: AppIconName;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}) {
  return <Ionicons name={nativeNames[name]} size={size} color={color} style={style} />;
}
