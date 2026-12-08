import React, { useCallback, useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { AppText as Text, Card, FeedbackMessage, H1, Muted, Pill, Screen, SectionTitle } from '../../src/components/UI';
import { payouts as demoPayouts } from '../../src/data/demo';
import { useTontines } from '../../src/context/TontinesContext';
import { api, isDemoMode } from '../../src/services/api';
import { colors } from '../../src/theme';

type PayoutRow = {
  id: string;
  tontineId: string;
  beneficiary: string;
  tontineName: string;
  amount?: number;
  date: string;
  status: string;
};
type ApiPayoutTurn = {
  id: number | string;
  turn_number: number;
  member?: { full_name?: string };
  planned_date?: string | null;
  status: string;
  payout?: { amount: number | string };
};
const money = (amount: number) => `${amount.toLocaleString('fr-FR')} FCFA`;

export default function Payouts() {
  const { tontines, loading: tontinesLoading, error: tontinesError } = useTontines();
  const [rows, setRows] = useState<PayoutRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    if (tontinesLoading) return () => { active = false; };
    if (tontinesError) {
      setError(tontinesError);
      setLoading(false);
      return () => { active = false; };
    }
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        if (isDemoMode) {
          if (active) setRows(demoPayouts.map((payout) => ({
            id: payout.id,
            tontineId: '',
            beneficiary: payout.beneficiary,
            tontineName: payout.tontineName,
            amount: payout.amount,
            date: payout.date,
            status: payout.status === 'paid' ? 'paid' : 'pending',
          })));
          return;
        }
        const results = await Promise.all(tontines.map(async (tontine) => {
          const response = await api<{ data: ApiPayoutTurn[] }>(`/tontines/${tontine.id}/payout-turns`);
          return response.data.map((turn) => ({
            id: String(turn.id),
            tontineId: tontine.id,
            beneficiary: turn.member?.full_name ?? `Tour ${turn.turn_number}`,
            tontineName: tontine.name,
            amount: turn.payout ? Number(turn.payout.amount) : undefined,
            date: turn.planned_date?.slice(0, 10) ?? 'À définir',
            status: turn.status,
          }));
        }));
        if (active) setRows(results.flat());
      } catch (requestError) {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Impossible de charger les distributions.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [tontines, tontinesLoading, tontinesError]));

  const distributed = rows.reduce((total, row) => total + (row.status === 'paid' ? row.amount ?? 0 : 0), 0);

  return (
    <Screen>
      <H1>Distributions</H1>
      <Muted>Suivez les bénéficiaires et les versements confirmés.</Muted>
      {error ? <FeedbackMessage message={error} tone="error" /> : null}
      <Card style={{ marginTop: 18, backgroundColor: colors.primary, borderColor: colors.primary }}>
        <Muted>Montant déjà distribué</Muted>
        <Text style={{ fontSize: 27, fontWeight: '800', color: '#fff', marginTop: 7 }}>{money(distributed)}</Text>
      </Card>
      <SectionTitle title="Tours de distribution" />
      {loading ? <Muted>Chargement des distributions…</Muted> : null}
      {!loading && rows.length === 0 ? <Muted>Aucun tour de distribution à afficher.</Muted> : null}
      <ScrollView>
        {rows.map((payout) => (
          <TouchableOpacity
            key={`${payout.tontineId}-${payout.id}`}
            accessibilityRole="button"
            onPress={() => { if (payout.tontineId) router.push(`/tontines/${payout.tontineId}`); }}
            disabled={!payout.tontineId}
          >
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>{payout.beneficiary}</Text>
                <Pill
                  label={payout.status === 'paid' ? 'Payée' : payout.status === 'selected' ? 'Bénéficiaire choisi' : 'À venir'}
                  tone={payout.status === 'paid' ? 'green' : payout.status === 'selected' ? 'yellow' : 'gray'}
                />
              </View>
              <Muted>{payout.tontineName} · {payout.date}</Muted>
              {payout.amount !== undefined ? (
                <Text style={{ fontSize: 20, fontWeight: '800', color: colors.primary, marginTop: 12 }}>{money(payout.amount)}</Text>
              ) : <Muted>Montant affiché après confirmation du versement.</Muted>}
            </Card>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </Screen>
  );
}
