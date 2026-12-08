import React from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FeedbackProvider } from '../src/components/UI';
import { AuthProvider } from '../src/context/AuthContext';
import { TontinesProvider } from '../src/context/TontinesContext';
import { colors, webFontFamily } from '../src/theme';

const client = new QueryClient();

export default function RootLayout() {
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <TontinesProvider>
          <FeedbackProvider>
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colors.background },
                headerTintColor: colors.text,
                headerTitleStyle: {
                  fontFamily: Platform.OS === 'web' ? webFontFamily : undefined,
                  fontWeight: '700',
                },
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)/login" options={{ title: 'Connexion' }} />
              <Stack.Screen name="(auth)/register" options={{ title: 'Créer un compte' }} />
              <Stack.Screen name="tontines/[id]" options={{ title: 'Détail de la tontine' }} />
              <Stack.Screen name="tontines/new" options={{ title: 'Créer une tontine' }} />
              <Stack.Screen name="contributions/new" options={{ title: 'Enregistrer un paiement' }} />
              <Stack.Screen name="contributions/period" options={{ title: 'Nouvelle période' }} />
            </Stack>
          </FeedbackProvider>
        </TontinesProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
