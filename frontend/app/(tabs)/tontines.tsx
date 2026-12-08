import React from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { AppIcon } from '../../src/components/AppIcon';
import { AppText as Text, Button, Card, FeedbackMessage, H1, Muted, Pill, Screen } from '../../src/components/UI';
import { useTontines } from '../../src/context/TontinesContext';
import { colors } from '../../src/theme';

const money = (amount: number) => `${amount.toLocaleString('fr-FR')} FCFA`;

export default function Tontines() {
  const { tontines, loading, error, refresh } = useTontines();
  const activeCount = tontines.filter((tontine) => tontine.status === 'active').length;
  const totalCollected = tontines.reduce((total, tontine) => total + tontine.collected, 0);

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ marginTop: 8, marginBottom: 8 }}>
          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 }}>
            VOTRE ACTIVITÉ
          </Text>
          <H1>Mes tontines</H1>
          <Muted>Suivez les groupes et leurs cotisations en un coup d’œil.</Muted>
        </View>

        <Card style={{ backgroundColor: colors.primaryDark, borderColor: colors.primaryDark }}>
          <Text style={{ color: '#D9EAE2', fontSize: 13 }}>Vue d’ensemble</Text>
          <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800', marginTop: 7 }}>
            {money(totalCollected)}
          </Text>
          <Text style={{ color: '#D9EAE2', marginTop: 4 }}>
            {activeCount} tontine{activeCount === 1 ? '' : 's'} active{activeCount === 1 ? '' : 's'}
          </Text>
        </Card>

        <Button title="+  Créer une tontine" onPress={() => router.push('/tontines/new')} />

        {loading ? (
          <Card style={{ marginTop: 18 }}>
            <Muted>Chargement de vos tontines…</Muted>
          </Card>
        ) : error ? (
          <Card style={{ marginTop: 18 }}>
            <FeedbackMessage message={error} tone="error" />
            <Button title="Réessayer" secondary onPress={() => void refresh()} />
          </Card>
        ) : tontines.length === 0 ? (
          <Card style={{ marginTop: 18, alignItems: 'center', paddingVertical: 28 }}>
            <AppIcon name="groups" size={34} color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800', marginTop: 12 }}>
              Aucun groupe pour le moment
            </Text>
            <Muted>Créez votre première tontine pour commencer.</Muted>
          </Card>
        ) : (
          <View style={{ marginTop: 18 }}>
            {tontines.map((tontine) => {
              const progress = tontine.expected > 0
                ? Math.min(100, Math.round((tontine.collected / tontine.expected) * 100))
                : 0;
              const statusLabel = tontine.status === 'active'
                ? 'Active'
                : tontine.status === 'completed'
                  ? 'Terminée'
                  : 'En pause';

              return (
                <TouchableOpacity
                  key={tontine.id}
                  accessibilityRole="button"
                  onPress={() => router.push(`/tontines/${tontine.id}`)}
                >
                  <Card>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
                          {tontine.name}
                        </Text>
                        <Muted>{tontine.type} · {tontine.frequency}</Muted>
                      </View>
                      <Pill label={statusLabel} tone={tontine.status === 'active' ? 'green' : 'gray'} />
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 }}>
                      <View>
                        <Muted>Cotisation</Muted>
                        <Text style={{ color: colors.primary, fontSize: 18, fontWeight: '800', marginTop: 3 }}>
                          {money(tontine.contributionAmount)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Muted>{tontine.additionalMembersLimit === undefined ? 'Membres' : 'Participants'}</Muted>
                        <Text style={{ color: colors.text, fontWeight: '800', marginTop: 5 }}>
                          {tontine.additionalMembersLimit === undefined
                            ? tontine.membersCount
                            : `${tontine.additionalMembersCount ?? 0} / ${tontine.additionalMembersLimit}`}
                        </Text>
                      </View>
                    </View>

                    <View style={{ marginTop: 16 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 }}>
                        <Muted>Progression</Muted>
                        <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>{progress}%</Text>
                      </View>
                      <View style={{ height: 7, backgroundColor: colors.background, borderRadius: 8, overflow: 'hidden' }}>
                        <View style={{ height: 7, width: `${progress}%`, backgroundColor: colors.accent, borderRadius: 8 }} />
                      </View>
                    </View>
                  </Card>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
