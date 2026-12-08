import React, { useCallback, useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { AppText as Text, Button, Card, FeedbackMessage, Field, H1, Muted, Pill, Screen, SectionTitle } from '../../src/components/UI';
import { contributions as demoContributions, members as demoMembers } from '../../src/data/demo';
import { useAuth } from '../../src/context/AuthContext';
import { useTontines } from '../../src/context/TontinesContext';
import { api, isDemoMode } from '../../src/services/api';
import { colors } from '../../src/theme';

const money = (amount: number) => `${amount.toLocaleString('fr-FR')} FCFA`;
const paymentLabels: Record<string, string> = {
  cash: 'Espèces',
  orange_money: 'Orange Money',
  moov_money: 'Moov Money',
  bank: 'Banque',
  other: 'Autre',
};
const payoutMethods = [
  { value: 'cash', label: 'Espèces' },
  { value: 'orange_money', label: 'Orange Money' },
  { value: 'moov_money', label: 'Moov Money' },
  { value: 'bank', label: 'Banque' },
  { value: 'other', label: 'Autre' },
] as const;

type MemberView = { id: string; userId?: string; name: string; phone: string; role: string; status: string };
type ContributionView = {
  id: string;
  memberName: string;
  periodLabel: string;
  amount: number;
  date: string;
  method: string;
  status: string;
};
type TurnView = { id: string; number: number; memberId: string; memberName: string; plannedDate: string; status: string; amount?: number };
type PeriodView = {
  id: string;
  label: string;
  dueDate: string;
  expectedAmount: number;
  payments: { memberId: string; amount: number }[];
};
type ApiMember = { id: number | string; user_id?: number | string | null; full_name: string; phone: string; role: string; status: string };
type ApiPeriod = {
  id: number | string;
  label: string;
  due_date: string;
  expected_amount: number | string;
  payments?: { member_id: number | string; amount: number | string }[];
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
type ApiPayoutTurn = {
  id: number | string;
  turn_number: number;
  member?: { id?: number | string; full_name?: string };
  planned_date?: string | null;
  status: string;
  payout?: { amount: number | string };
};

export default function TontineDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tontines, loading, refresh } = useTontines();
  const { user } = useAuth();
  const tontine = tontines.find((item) => item.id === id);
  const [detailMembers, setDetailMembers] = useState<MemberView[]>([]);
  const [detailContributions, setDetailContributions] = useState<ContributionView[]>([]);
  const [detailTurns, setDetailTurns] = useState<TurnView[]>([]);
  const [detailPeriods, setDetailPeriods] = useState<PeriodView[]>([]);
  const [detailLoading, setDetailLoading] = useState(true);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [payoutMethod, setPayoutMethod] = useState<(typeof payoutMethods)[number]['value']>('cash');
  const [payoutBusyTurnId, setPayoutBusyTurnId] = useState<string | null>(null);
  const [payoutFeedback, setPayoutFeedback] = useState<{
    turnId: string;
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [editingTontine, setEditingTontine] = useState(false);
  const [tontineName, setTontineName] = useState('');
  const [tontineDescription, setTontineDescription] = useState('');
  const [tontineBusy, setTontineBusy] = useState(false);
  const [tontineFeedback, setTontineFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmTontineDelete, setConfirmTontineDelete] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setDetailError(null);
      if (isDemoMode) {
        setDetailMembers((tontine?.participants ?? demoMembers).map((member) => ({
          id: member.id,
          userId: member.role === 'manager' ? 'demo-manager' : undefined,
          name: member.name,
          phone: member.phone,
          role: member.role,
          status: member.status,
        })));
        setDetailContributions(
          demoContributions
            .filter((contribution) => contribution.tontineName === tontine?.name)
            .map((contribution) => ({
              id: contribution.id,
              memberName: contribution.memberName,
              periodLabel: 'Cotisation',
              amount: contribution.amount,
              date: contribution.date,
              method: contribution.method,
              status: contribution.status,
            })),
        );
        setDetailTurns([]);
        setDetailPeriods([]);
        setDetailLoading(false);
        return () => {
          active = false;
        };
      }

      const loadDetails = async () => {
        setDetailLoading(true);
        try {
          await api(`/tontines/${id}/schedule/initialize`, { method: 'POST' });
          const [memberResult, contributionResult, turnResult, periodResult] = await Promise.all([
            api<{ data: ApiMember[] }>(`/tontines/${id}/members`),
            api<{ data: ApiContribution[] }>(`/tontines/${id}/contributions`),
            api<{ data: ApiPayoutTurn[] }>(`/tontines/${id}/payout-turns`),
            api<{ data: ApiPeriod[] }>(`/tontines/${id}/periods?include_payments=1`),
          ]);
          if (!active) return;
          setDetailMembers(memberResult.data.map((member) => ({
            id: String(member.id),
            userId: member.user_id == null ? undefined : String(member.user_id),
            name: member.full_name,
            phone: member.phone,
            role: member.role,
            status: member.status,
          })));
          setDetailContributions(contributionResult.data.map((contribution) => ({
            id: String(contribution.id),
            memberName: contribution.member?.full_name ?? 'Participant',
            periodLabel: contribution.period?.label ?? 'Cotisation',
            amount: Number(contribution.amount),
            date: contribution.paid_at.slice(0, 10),
            method: contribution.payment_method,
            status: contribution.status,
          })));
          setDetailTurns(turnResult.data.map((turn) => ({
            id: String(turn.id),
            number: turn.turn_number,
            memberId: String(turn.member?.id ?? ''),
            memberName: turn.member?.full_name ?? 'Participant',
            plannedDate: turn.planned_date?.slice(0, 10) ?? 'À définir',
            status: turn.status,
            amount: turn.payout ? Number(turn.payout.amount) : undefined,
          })));
          setDetailPeriods(periodResult.data.map((period) => ({
            id: String(period.id),
            label: period.label,
            dueDate: period.due_date.slice(0, 10),
            expectedAmount: Number(period.expected_amount),
            payments: (period.payments ?? []).map((payment) => ({
              memberId: String(payment.member_id),
              amount: Number(payment.amount),
            })),
          })));
        } catch (error) {
          if (active) {
            setDetailError(error instanceof Error ? error.message : 'Impossible de charger le détail de la tontine.');
          }
        } finally {
          if (active) setDetailLoading(false);
        }
      };

      void loadDetails();
      return () => {
        active = false;
      };
    }, [id, reloadKey, tontine?.name]),
  );

  if (!tontine && loading) {
    return <Screen><Muted>Chargement de la tontine…</Muted></Screen>;
  }
  if (!tontine) {
    return (
      <Screen>
        <H1>Tontine introuvable</H1>
        <Muted>Elle a peut-être été supprimée ou n’est pas accessible.</Muted>
        <Button title="Retour aux tontines" onPress={() => router.replace('/(tabs)/tontines')} />
      </Screen>
    );
  }

  const progress = tontine.expected > 0
    ? Math.min(100, Math.round((tontine.collected / tontine.expected) * 100))
    : 0;
  const visibleMembers = detailMembers.filter((member) => member.role !== 'manager');
  const visibleContributions = detailContributions;
  const statusLabel = tontine.status === 'active'
    ? 'Active'
    : tontine.status === 'completed'
      ? 'Terminée'
      : 'En pause';

  const selectBeneficiary = async (turnId: string, memberId: string) => {
    setPayoutBusyTurnId(turnId);
    setPayoutFeedback(null);
    try {
      if (isDemoMode) {
        throw new Error('Le choix du bénéficiaire nécessite une connexion au serveur.');
      }

      const result = await api<{ data: ApiPayoutTurn[] }>(`/payout-turns/${turnId}/beneficiary`, {
        method: 'PATCH',
        body: JSON.stringify({ member_id: memberId }),
      });
      setDetailTurns(result.data.map((turn) => ({
        id: String(turn.id),
        number: turn.turn_number,
        memberId: String(turn.member?.id ?? ''),
        memberName: turn.member?.full_name ?? 'Participant',
        plannedDate: turn.planned_date?.slice(0, 10) ?? 'À définir',
        status: turn.status,
        amount: turn.payout ? Number(turn.payout.amount) : undefined,
      })));
      setPayoutFeedback({
        turnId,
        type: 'success',
        message: 'Bénéficiaire choisi. Confirmez le versement après remise effective de la cagnotte.',
      });
    } catch (error) {
      setPayoutFeedback({
        turnId,
        type: 'error',
        message: error instanceof Error ? error.message : 'Impossible de choisir ce bénéficiaire.',
      });
    } finally {
      setPayoutBusyTurnId(null);
    }
  };

  const confirmPayout = async (turnId: string, amount: number) => {
    setPayoutBusyTurnId(turnId);
    setPayoutFeedback(null);
    try {
      if (isDemoMode) {
        throw new Error('La confirmation du versement nécessite une connexion au serveur.');
      }

      await api(`/payout-turns/${turnId}/confirm`, {
        method: 'POST',
        body: JSON.stringify({ amount, payment_method: payoutMethod }),
      });
      setPayoutFeedback({
        turnId,
        type: 'success',
        message: 'Versement confirmé.',
      });
      setReloadKey((value) => value + 1);
      await refresh();
    } catch (error) {
      setPayoutFeedback({
        turnId,
        type: 'error',
        message: error instanceof Error ? error.message : 'Impossible de confirmer le versement.',
      });
    } finally {
      setPayoutBusyTurnId(null);
    }
  };

  const isManager = user?.role === 'platform_admin'
    || detailMembers.some((member) => member.role === 'manager' && member.userId === user?.id);
  const saveTontine = async () => {
    setTontineBusy(true);
    setTontineFeedback(null);
    try {
      if (isDemoMode) throw new Error('La modification nécessite une connexion au serveur.');
      await api(`/tontines/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: tontineName.trim(), description: tontineDescription.trim() }),
      });
      setEditingTontine(false);
      setTontineFeedback({ type: 'success', message: 'Tontine mise à jour.' });
      await refresh();
    } catch (error) {
      setTontineFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Impossible de modifier la tontine.' });
    } finally {
      setTontineBusy(false);
    }
  };

  const toggleTontineStatus = async () => {
    setTontineBusy(true);
    setTontineFeedback(null);
    try {
      if (isDemoMode) throw new Error('Cette action nécessite une connexion au serveur.');
      await api(`/tontines/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: tontine.status === 'active' ? 'paused' : 'active' }),
      });
      setTontineFeedback({ type: 'success', message: tontine.status === 'active' ? 'Tontine mise en pause.' : 'Tontine réactivée.' });
      await refresh();
    } catch (error) {
      setTontineFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Impossible de modifier le statut.' });
    } finally {
      setTontineBusy(false);
    }
  };

  const deleteTontine = async () => {
    setTontineBusy(true);
    setTontineFeedback(null);
    try {
      if (isDemoMode) throw new Error('La suppression nécessite une connexion au serveur.');
      await api(`/tontines/${id}`, { method: 'DELETE' });
      await refresh();
      router.replace('/(tabs)/tontines');
    } catch (error) {
      setTontineFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Impossible de supprimer la tontine.' });
    } finally {
      setTontineBusy(false);
    }
  };

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 }}>
          DÉTAIL DU GROUPE
        </Text>
        <H1>{tontine.name}</H1>
        <Muted>{tontine.description || 'Aucune description pour le moment.'}</Muted>

        <Card style={{ backgroundColor: colors.primaryDark, borderColor: colors.primaryDark, marginTop: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Muted>{tontine.type} · {tontine.frequency}</Muted>
            <Pill label={statusLabel} tone={tontine.status === 'active' ? 'green' : 'gray'} />
          </View>
          <Text style={{ fontSize: 27, fontWeight: '800', color: '#fff', marginTop: 18 }}>
            {money(tontine.collected)}
          </Text>
          <Text style={{ color: '#D9EAE2', marginTop: 4 }}>
            collectés sur {money(tontine.expected)}
          </Text>
          <View style={{ height: 7, backgroundColor: '#ffffff35', borderRadius: 8, marginTop: 14, overflow: 'hidden' }}>
            <View style={{ height: 7, width: `${progress}%`, backgroundColor: colors.accent, borderRadius: 8 }} />
          </View>
          <Text style={{ color: '#D9EAE2', marginTop: 7, fontSize: 12 }}>{progress}% de l’objectif atteint</Text>
          <Text style={{ color: '#fff', marginTop: 16, fontWeight: '700' }}>
            Cotisation : {money(tontine.contributionAmount)}
          </Text>
          <Text style={{ color: '#D9EAE2', marginTop: 5 }}>Début : {tontine.nextDate}</Text>
          {tontine.durationMonths !== undefined ? (
            <Text style={{ color: '#D9EAE2', marginTop: 5 }}>Durée : {tontine.durationMonths} mois</Text>
          ) : null}
          {tontine.additionalMembersLimit !== undefined ? (
            <Text style={{ color: '#D9EAE2', marginTop: 5 }}>
              Participants : {tontine.additionalMembersCount ?? 0} / {tontine.additionalMembersLimit} (gestionnaire exclu)
            </Text>
          ) : null}
        </Card>

        {isManager && !isDemoMode ? (
          <Card>
            <SectionTitle title="Gestion de la tontine" />
            {tontineFeedback ? <FeedbackMessage message={tontineFeedback.message} tone={tontineFeedback.type} /> : null}
            {editingTontine ? (
              <>
                <Field label="Nom" value={tontineName} onChangeText={setTontineName} />
                <Field label="Description" value={tontineDescription} onChangeText={setTontineDescription} multiline />
                <Button title="Enregistrer" disabled={tontineBusy} onPress={() => void saveTontine()} />
                <Button title="Annuler" secondary onPress={() => setEditingTontine(false)} />
              </>
            ) : (
              <>
                <Button title="Modifier le nom et la description" secondary onPress={() => {
                  setTontineName(tontine.name);
                  setTontineDescription(tontine.description);
                  setEditingTontine(true);
                  setTontineFeedback(null);
                }} />
                {tontine.status !== 'completed' ? (
                  <Button
                    title={tontine.status === 'active' ? 'Mettre en pause' : 'Réactiver la tontine'}
                    secondary
                    disabled={tontineBusy}
                    onPress={() => void toggleTontineStatus()}
                  />
                ) : null}
                {confirmTontineDelete ? (
                  <>
                    <Muted>La suppression est définitive et refusée si une cotisation ou un versement existe.</Muted>
                    <Button title="Confirmer la suppression" disabled={tontineBusy} onPress={() => void deleteTontine()} />
                    <Button title="Annuler" secondary onPress={() => setConfirmTontineDelete(false)} />
                  </>
                ) : (
                  <Button title="Supprimer la tontine vide" secondary disabled={tontineBusy} onPress={() => setConfirmTontineDelete(true)} />
                )}
              </>
            )}
          </Card>
        ) : null}

        <SectionTitle title="Membres" />
        {detailLoading ? <Card><Muted>Chargement des membres…</Muted></Card> : null}
        {detailError ? (
          <Card>
            <FeedbackMessage message={detailError} tone="error" />
            <Button title="Réessayer" secondary onPress={() => setReloadKey((value) => value + 1)} />
          </Card>
        ) : null}
        {visibleMembers.length ? visibleMembers.map((member) => (
          <Card key={member.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View>
              <Text style={{ color: colors.text, fontWeight: '700' }}>{member.name}</Text>
              <Muted>{member.phone} · {member.role === 'manager' ? 'Gestionnaire' : member.role === 'treasurer' ? 'Trésorier' : 'Participant'}</Muted>
            </View>
            <Pill label={member.status === 'active' ? 'Actif' : member.status === 'suspended' ? 'Suspendu' : 'Inactif'} tone={member.status === 'active' ? 'green' : 'gray'} />
          </Card>
        )) : (
          !detailLoading && !detailError ? <Card><Muted>Aucun participant n’a encore été ajouté à cette tontine.</Muted></Card> : null
        )}

        <SectionTitle title="Ordre des bénéficiaires" />
        {detailTurns.length ? detailTurns.map((turn) => (
          <Card key={turn.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>
                Tour {turn.number} · {turn.memberName}
              </Text>
              <Muted>{turn.plannedDate}{turn.amount !== undefined ? ` · ${money(turn.amount)}` : ''}</Muted>
            </View>
            <Pill
              label={turn.status === 'paid' ? 'Versée' : turn.status === 'selected' ? 'Bénéficiaire choisi' : 'À venir'}
              tone={turn.status === 'paid' || turn.status === 'selected' ? 'green' : 'yellow'}
            />
          </Card>
        )) : (
          !detailLoading && !detailError ? <Card><Muted>Les tours seront attribués dans l’ordre d’ajout des participants.</Muted></Card> : null
        )}

        <SectionTitle title="Échéances de cotisation" />
        {detailPeriods.length ? detailPeriods.map((period) => {
          const participants = detailMembers.filter((member) => member.status === 'active' && member.role !== 'manager');
          const paidParticipantCount = participants.filter((member) => (
            (period.payments.find((payment) => payment.memberId === member.id)?.amount ?? 0) >= period.expectedAmount
          )).length;
          const periodComplete = participants.length > 0 && paidParticipantCount === participants.length;
          const potAmount = period.expectedAmount * participants.length;
          const periodTurn = detailTurns.find((turn) => turn.plannedDate === period.dueDate);
          const allPreviousTurnsPaid = periodTurn !== undefined
            && detailTurns.every((turn) => turn.number >= periodTurn.number || turn.status === 'paid');
          const participantCountMatchesDuration = tontine.durationMonths !== undefined
            && participants.length === tontine.durationMonths;
          const payoutReady = tontine.type === 'Rotative'
            && periodComplete
            && participantCountMatchesDuration
            && periodTurn !== undefined
            && periodTurn.status !== 'paid'
            && allPreviousTurnsPaid;
          const eligibleTurns = periodTurn
            ? detailTurns.filter((turn) => turn.number >= periodTurn.number && turn.status !== 'paid')
            : [];
          return (
            <Card key={period.id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>{period.label}</Text>
                  <Muted>Échéance : {period.dueDate} · {money(period.expectedAmount)} par participant</Muted>
                </View>
                <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
                  <Muted>Cagnotte prévue</Muted>
                  <Text style={{ color: colors.primary, fontWeight: '800' }}>
                    {money(potAmount)}
                  </Text>
                </View>
              </View>
              {participants.map((member) => {
                const paid = period.payments.find((payment) => payment.memberId === member.id)?.amount ?? 0;
                const settled = paid >= period.expectedAmount;
                return (
                  <View
                    key={member.id}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 10,
                      paddingTop: 9,
                      borderTopWidth: 1,
                      borderTopColor: colors.border,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontSize: 13 }}>{member.name}</Text>
                      <Muted>{money(paid)} / {money(period.expectedAmount)}</Muted>
                    </View>
                    <Pill
                      label={settled ? 'Payée' : paid > 0 ? 'Partielle' : 'À payer'}
                      tone={settled ? 'green' : paid > 0 ? 'yellow' : 'gray'}
                    />
                  </View>
                );
              })}
              {tontine.type === 'Rotative' ? (
                <View style={{ marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Muted>Cotisations complètes</Muted>
                    <Pill
                      label={`${paidParticipantCount} / ${participants.length}`}
                      tone={periodComplete ? 'green' : 'yellow'}
                    />
                  </View>
                  {periodComplete && !participantCountMatchesDuration ? (
                    <Muted>Ajoutez tous les participants prévus avant la distribution.</Muted>
                  ) : null}
                  {periodComplete && !periodTurn ? (
                    <Muted>Aucun tour de distribution n’est prévu pour cette période.</Muted>
                  ) : null}
                  {periodTurn?.status === 'paid' ? (
                    <Muted>
                      Cagnotte versée à {periodTurn.memberName}
                      {periodTurn.amount !== undefined ? ` · ${money(periodTurn.amount)}` : ''}.
                    </Muted>
                  ) : null}
                  {payoutReady && periodTurn ? (
                    <>
                      <Text style={{ color: colors.muted, marginTop: 10 }}>
                        {periodTurn.status === 'selected'
                          ? `Bénéficiaire choisi : ${periodTurn.memberName}.`
                          : 'Choisissez le participant qui recevra la cagnotte.'}
                      </Text>
                      {eligibleTurns.map((eligibleTurn) => {
                        const selected = eligibleTurn.memberId === periodTurn.memberId;
                        return (
                          <TouchableOpacity
                            key={eligibleTurn.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            disabled={payoutBusyTurnId === periodTurn.id || (selected && periodTurn.status === 'selected')}
                            onPress={() => void selectBeneficiary(periodTurn.id, eligibleTurn.memberId)}
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: 11,
                              marginTop: 8,
                              borderWidth: 1,
                              borderColor: selected ? colors.primary : colors.border,
                              borderRadius: 12,
                              backgroundColor: selected ? colors.paleGreen : colors.surface,
                              opacity: payoutBusyTurnId === periodTurn.id ? 0.6 : 1,
                            }}
                          >
                            <Text style={{ color: selected ? colors.primary : colors.text, fontWeight: '700' }}>
                              {eligibleTurn.memberName}
                            </Text>
                            <Pill
                              label={selected ? (periodTurn.status === 'selected' ? 'Choisi' : 'Attribution provisoire') : 'Choisir'}
                              tone={selected ? 'green' : 'gray'}
                            />
                          </TouchableOpacity>
                        );
                      })}
                      <Text style={{ color: colors.muted, marginTop: 12 }}>Mode de versement</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 7 }}>
                        {payoutMethods.map((method) => {
                          const selected = payoutMethod === method.value;
                          return (
                            <TouchableOpacity
                              key={method.value}
                              accessibilityRole="button"
                              accessibilityState={{ selected }}
                              onPress={() => setPayoutMethod(method.value)}
                              style={{
                                borderWidth: 1,
                                borderColor: selected ? colors.primary : colors.border,
                                backgroundColor: selected ? colors.paleGreen : colors.surface,
                                borderRadius: 16,
                                paddingHorizontal: 10,
                                paddingVertical: 7,
                              }}
                            >
                              <Text style={{ color: selected ? colors.primary : colors.text, fontSize: 12 }}>
                                {method.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                      <Button
                        title={payoutBusyTurnId === periodTurn.id ? 'Traitement…' : `Confirmer le versement · ${money(potAmount)}`}
                        onPress={() => void confirmPayout(periodTurn.id, potAmount)}
                        disabled={payoutBusyTurnId !== null || periodTurn.status !== 'selected'}
                      />
                      <Text style={{ color: colors.muted, marginTop: 8 }}>
                        Confirmez uniquement après avoir remis la cagnotte au bénéficiaire.
                      </Text>
                      {payoutFeedback?.turnId === periodTurn.id ? (
                        <FeedbackMessage message={payoutFeedback.message} tone={payoutFeedback.type} />
                      ) : null}
                    </>
                  ) : null}
                  {periodComplete && periodTurn && !allPreviousTurnsPaid && periodTurn.status !== 'paid' ? (
                    <Muted>Les tours précédents doivent être versés avant celui-ci.</Muted>
                  ) : null}
                </View>
              ) : null}
            </Card>
          );
        }) : (
          !detailLoading && !detailError ? <Card><Muted>Aucune échéance mensuelle n’est programmée.</Muted></Card> : null
        )}

        <SectionTitle title="Dernières cotisations" />
        {detailLoading ? <Card><Muted>Chargement des cotisations…</Muted></Card> : null}
        {visibleContributions.length ? visibleContributions.map((contribution) => (
          <Card key={contribution.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{contribution.memberName}</Text>
              <Pill
                label={contribution.status === 'confirmed' ? 'Confirmée' : contribution.status === 'reversed' ? 'Annulée' : 'En attente'}
                tone={contribution.status === 'confirmed' ? 'green' : 'gray'}
              />
            </View>
            <Muted>{contribution.periodLabel} · {contribution.date} · {paymentLabels[contribution.method] ?? contribution.method}</Muted>
            <Text style={{ color: colors.primary, fontWeight: '800', marginTop: 5 }}>
              {money(contribution.amount)}
            </Text>
          </Card>
        )) : (
          !detailLoading && !detailError ? <Card><Muted>Aucune cotisation enregistrée pour le moment.</Muted></Card> : null
        )}

        <Button
          title="Enregistrer un paiement"
          onPress={() => router.push({ pathname: '/contributions/new', params: { tontineId: tontine.id } })}
        />
      </ScrollView>
    </Screen>
  );
}
