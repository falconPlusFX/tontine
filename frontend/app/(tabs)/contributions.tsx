import React, { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { AppText as Text, Button, Card, FeedbackMessage, Field, H1, Muted, Pill, Screen, SectionTitle } from '../../src/components/UI';
import { contributions as demoContributions } from '../../src/data/demo';
import { useTontines } from '../../src/context/TontinesContext';
import { api, isDemoMode } from '../../src/services/api';
import { colors } from '../../src/theme';

type ContributionRow = {
  id: string;
  tontineId: string;
  memberName: string;
  tontineName: string;
  periodLabel: string;
  amount: number;
  date: string;
  method: string;
  status: string;
};
type ApiContribution = {
  id: number | string;
  member?: { full_name?: string };
  period?: { label?: string };
  amount: number | string;
  paid_at: string;
  payment_method: string;
  status: string;
};
const paymentLabels: Record<string, string> = {
  cash: 'Espèces',
  orange_money: 'Orange Money',
  moov_money: 'Moov Money',
  bank: 'Banque',
  other: 'Autre',
};
const money = (amount: number) => `${amount.toLocaleString('fr-FR')} FCFA`;

export default function Contributions() {
  const { tontines, loading: tontinesLoading, error: tontinesError } = useTontines();
  const [rows, setRows] = useState<ContributionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reversingId, setReversingId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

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
          if (active) setRows(demoContributions.map((contribution) => ({
            id: contribution.id,
            tontineId: '',
            memberName: contribution.memberName,
            tontineName: contribution.tontineName,
            periodLabel: 'Cotisation',
            amount: contribution.amount,
            date: contribution.date,
            method: contribution.method,
            status: contribution.status,
          })));
          return;
        }
        const results = await Promise.all(tontines.map(async (tontine) => {
          const response = await api<{ data: ApiContribution[] }>(`/tontines/${tontine.id}/contributions`);
          return response.data.map((contribution) => ({
            id: String(contribution.id),
            tontineId: tontine.id,
            memberName: contribution.member?.full_name ?? 'Participant',
            tontineName: tontine.name,
            periodLabel: contribution.period?.label ?? 'Cotisation',
            amount: Number(contribution.amount),
            date: contribution.paid_at.slice(0, 10),
            method: contribution.payment_method,
            status: contribution.status,
          }));
        }));
        if (active) setRows(results.flat().sort((a, b) => b.date.localeCompare(a.date)));
      } catch (requestError) {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Impossible de charger les cotisations.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [tontines, tontinesLoading, tontinesError, reloadKey]));

  const reverseContribution = async (contributionId: string) => {
    if (reason.trim().length < 5) {
      setError('Indiquez un motif d’au moins cinq caractères pour annuler une cotisation.');
      return;
    }
    setBusyId(contributionId);
    setError(null);
    try {
      await api(`/contributions/${contributionId}/reverse`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() }),
      });
      setReversingId(null);
      setReason('');
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible d’annuler cette cotisation.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmedCount = rows.filter((row) => row.status === 'confirmed').length;
  const reversedCount = rows.filter((row) => row.status === 'reversed' || row.status === 'reversal').length;

  return (
    <Screen>
      <H1>Cotisations</H1>
      <Muted>Historique des paiements. Une annulation crée une contre-passation et conserve la trace comptable.</Muted>
      {error ? <FeedbackMessage message={error} tone="error" /> : null}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        <Card style={{ flex: 1 }}>
          <Muted>Confirmées</Muted>
          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.primary }}>{confirmedCount}</Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Muted>Annulées</Muted>
          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.warning }}>{reversedCount}</Text>
        </Card>
      </View>
      <Button title="+ Enregistrer un paiement" onPress={() => router.push('/contributions/new')} />
      <SectionTitle title="Historique" />
      {loading ? <Muted>Chargement des cotisations…</Muted> : null}
      {!loading && rows.length === 0 ? <Muted>Aucune cotisation enregistrée.</Muted> : null}
      <ScrollView>
        {rows.map((contribution) => {
          const isReversal = contribution.status === 'reversal';
          const statusLabel = isReversal ? 'Contre-passation'
            : contribution.status === 'confirmed' ? 'Confirmée'
              : contribution.status === 'pending' ? 'En attente' : 'Annulée';
          const tone = contribution.status === 'confirmed' || isReversal ? 'green'
            : contribution.status === 'pending' ? 'yellow' : 'gray';
          return (
            <Card key={`${contribution.tontineId}-${contribution.id}`}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>{contribution.memberName}</Text>
                <Pill label={statusLabel} tone={tone} />
              </View>
              <Muted>{contribution.tontineName} · {contribution.periodLabel} · {contribution.date}</Muted>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
                <Muted>{paymentLabels[contribution.method] ?? contribution.method}</Muted>
                <Text style={{ fontWeight: '800', color: contribution.amount < 0 ? colors.danger : colors.primary }}>
                  {money(contribution.amount)}
                </Text>
              </View>
              {!isDemoMode && contribution.status === 'confirmed' ? (
                reversingId === contribution.id ? (
                  <View style={{ marginTop: 12 }}>
                    <Field label="Motif de l’annulation" value={reason} onChangeText={setReason} multiline />
                    <Button title="Confirmer l’annulation" disabled={busyId === contribution.id} onPress={() => void reverseContribution(contribution.id)} />
                    <Button title="Abandonner" secondary onPress={() => { setReversingId(null); setReason(''); }} />
                  </View>
                ) : (
                  <Button title="Annuler cette cotisation" secondary onPress={() => { setReversingId(contribution.id); setError(null); }} />
                )
              ) : null}
            </Card>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
