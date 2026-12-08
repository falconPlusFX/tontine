import React from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { AppIcon } from '../../src/components/AppIcon';
import { AppText as Text, Button, Card, FeedbackMessage, H1, Muted, Pill, Screen, SectionTitle } from '../../src/components/UI';
import { useTontines } from '../../src/context/TontinesContext';
import { useAuth } from '../../src/context/AuthContext';
import { colors } from '../../src/theme';

const money = (amount: number) => `${amount.toLocaleString('fr-FR')} FCFA`;

export default function Dashboard() {
  const { user } = useAuth();
  const { tontines, stats, loading, error, refresh } = useTontines();
  const activeCount = tontines.filter((tontine) => tontine.status === 'active').length;
  const memberCount = tontines.reduce((total, tontine) => total + tontine.membersCount, 0);
  const firstName = user?.name.trim().split(/\s+/)[0] ?? 'Gestionnaire';
  const initials = user?.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() ?? 'T';
  const date = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>
              ESPACE GESTIONNAIRE
            </Text>
            <Muted>{date}</Muted>
            <H1>Bonjour, {firstName}</H1>
          </View>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.paleGreen,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text style={{ color: colors.primary, fontSize: 16, fontWeight: '800' }}>{initials}</Text>
          </View>
        </View>

        <Card style={{ backgroundColor: colors.primaryDark, borderColor: colors.primaryDark, marginTop: 12, overflow: 'hidden' }}>
          <View
            style={{
              position: 'absolute',
              width: 150,
              height: 150,
              borderRadius: 75,
              backgroundColor: colors.primary,
              right: -48,
              top: -62,
            }}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <AppIcon name="wallet" size={17} color="#D9EAE2" />
            <Text style={{ color: '#D9EAE2', fontSize: 13, fontWeight: '600' }}>Total collecté</Text>
          </View>
          <Text style={{ color: '#fff', fontSize: 29, fontWeight: '800', marginTop: 12 }}>
            {money(stats.collected)}
          </Text>
          <Text style={{ color: '#D9EAE2', fontSize: 12, marginTop: 6 }}>
            {money(stats.expected)} attendus
          </Text>
        </Card>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Card style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AppIcon name="groups" size={18} color={colors.primary} />
              <Muted>Tontines actives</Muted>
            </View>
            <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800', marginTop: 9 }}>
              {loading ? '—' : activeCount}
            </Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AppIcon name="personAdd" size={18} color={colors.accent} />
              <Muted>Membres cumulés</Muted>
            </View>
            <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800', marginTop: 9 }}>
              {loading ? '—' : memberCount}
            </Text>
          </Card>
        </View>

        <Button title="+  Créer une tontine" onPress={() => router.push('/tontines/new')} />

        <SectionTitle
          title="Vos tontines"
          action="Tout voir"
          onAction={() => router.push('/(tabs)/tontines')}
        />

        {error ? <FeedbackMessage message={error} tone="error" /> : null}
        {error ? <Button title="Réessayer" secondary onPress={() => void refresh()} /> : null}
        {loading ? (
          <Card><Muted>Chargement de vos groupes…</Muted></Card>
        ) : tontines.length === 0 ? (
          <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
            <AppIcon name="sparkles" size={30} color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800', marginTop: 10 }}>
              Votre première tontine vous attend
            </Text>
            <Muted>Créez un groupe pour commencer à suivre les cotisations.</Muted>
          </Card>
        ) : (
          tontines.slice(0, 3).map((tontine) => {
            const progress = tontine.expected > 0
              ? Math.min(100, Math.round((tontine.collected / tontine.expected) * 100))
              : 0;
            return (
              <TouchableOpacity
                key={tontine.id}
                accessibilityRole="button"
                onPress={() => router.push(`/tontines/${tontine.id}`)}
              >
                <Card>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800' }}>{tontine.name}</Text>
                      <Muted>{tontine.type} · {tontine.membersCount} membres</Muted>
                    </View>
                    <Pill label={tontine.status === 'active' ? 'Active' : 'Terminée'} />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 15 }}>
                    <Text style={{ color: colors.primary, fontWeight: '800' }}>{money(tontine.collected)}</Text>
                    <Muted>{progress}% de l’objectif</Muted>
                  </View>
                  <View style={{ height: 6, backgroundColor: colors.background, borderRadius: 8, marginTop: 8, overflow: 'hidden' }}>
                    <View style={{ height: 6, width: `${progress}%`, backgroundColor: colors.accent, borderRadius: 8 }} />
                  </View>
                </Card>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </Screen>
  );
}
