import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { AppText as Text, Button, Card, FeedbackMessage, Field, H1, Muted, Pill, Screen } from '../../src/components/UI';
import { members as demoMembers } from '../../src/data/demo';
import { api, isDemoMode } from '../../src/services/api';
import { useTontines } from '../../src/context/TontinesContext';
import { colors } from '../../src/theme';

type MemberOption = { id: string; name: string; phone: string };
type PeriodOption = { id: string; label: string; dueDate: string; expectedAmount: number };
type ApiMember = { id: number | string; full_name: string; phone: string; status: string; role: string };
type ApiPeriod = { id: number | string; label: string; due_date: string; expected_amount: number | string };

const paymentMethods = [
  { value: 'cash', label: 'Espèces' },
  { value: 'orange_money', label: 'Orange Money' },
  { value: 'moov_money', label: 'Moov Money' },
  { value: 'other', label: 'Autre' },
] as const;

function todayAsDateInput() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export default function NewContribution() {
  const { tontineId: requestedTontineId } = useLocalSearchParams<{
    tontineId?: string;
  }>();
  const { tontines, loading: tontinesLoading, refresh } = useTontines();
  const [tontineId, setTontineId] = useState('');
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [periods, setPeriods] = useState<PeriodOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberId, setMemberId] = useState('');
  const [periodId, setPeriodId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<(typeof paymentMethods)[number]['value']>('cash');
  const [paidAt, setPaidAt] = useState(todayAsDateInput);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!tontines.length) return;
    if (requestedTontineId && tontines.some((tontine) => tontine.id === requestedTontineId)) {
      setTontineId((current) => current || requestedTontineId);
    } else {
      setTontineId((current) => current || tontines[0].id);
    }
  }, [requestedTontineId, tontines]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const selectedTontine = tontines.find((tontine) => tontine.id === tontineId);

      setMembers([]);
      setPeriods([]);
      setOptionsError(null);
      setMemberId('');
      setPeriodId('');
      setMemberSearch('');

      if (!selectedTontine) {
        setOptionsLoading(tontinesLoading);
        return () => {
          active = false;
        };
      }

      if (isDemoMode) {
        const demoTontineMembers = selectedTontine.participants ?? demoMembers;
        setMembers(
          demoTontineMembers
            .filter((member) => member.status === 'active' && member.role !== 'manager')
            .map((member) => ({ id: member.id, name: member.name, phone: member.phone })),
        );
        setPeriods([{
          id: `demo-period-${selectedTontine.id}`,
          label: `Période ${selectedTontine.frequency.toLowerCase()}`,
          dueDate: todayAsDateInput(),
          expectedAmount: selectedTontine.contributionAmount,
        }]);
        setOptionsLoading(false);
        return () => {
          active = false;
        };
      }

      const loadOptions = async () => {
        setOptionsLoading(true);
        try {
          await api(`/tontines/${tontineId}/schedule/initialize`, { method: 'POST' });
          const [memberResult, periodResult] = await Promise.all([
            api<{ data: ApiMember[] }>(`/tontines/${tontineId}/members`),
            api<{ data: ApiPeriod[] }>(`/tontines/${tontineId}/periods`),
          ]);
          if (!active) return;
          setMembers(
            memberResult.data
              .filter((member) => member.status === 'active' && member.role !== 'manager')
              .map((member) => ({
                id: String(member.id),
                name: member.full_name,
                phone: member.phone,
              })),
          );
          setPeriods(
            periodResult.data.map((period) => ({
              id: String(period.id),
              label: period.label,
              dueDate: period.due_date.slice(0, 10),
              expectedAmount: Number(period.expected_amount),
            })),
          );
        } catch (error) {
          if (active) {
            setOptionsError(error instanceof Error ? error.message : 'Impossible de charger les données du paiement.');
          }
        } finally {
          if (active) setOptionsLoading(false);
        }
      };

      void loadOptions();
      return () => {
        active = false;
      };
    }, [reloadKey, tontineId, tontines, tontinesLoading]),
  );

  const selectedTontine = tontines.find((tontine) => tontine.id === tontineId);
  const selectedMember = members.find((member) => member.id === memberId);
  const selectedPeriod = periods.find((period) => period.id === periodId);
  const matchingMembers = useMemo(() => {
    const query = memberSearch.trim().toLocaleLowerCase();
    return members
      .filter((member) => !query || `${member.name} ${member.phone}`.toLocaleLowerCase().includes(query))
      .slice(0, 6);
  }, [memberSearch, members]);

  const submit = async () => {
    const paymentAmount = Number(amount.replace(/\s/g, ''));
    if (!tontineId || !selectedTontine) {
      setFeedback({ type: 'error', message: 'Sélectionnez une tontine.' });
      return;
    }
    if (!memberId) {
      setFeedback({ type: 'error', message: 'Sélectionnez un membre actif.' });
      return;
    }
    if (!periodId) {
      setFeedback({ type: 'error', message: 'Sélectionnez une période de cotisation ouverte.' });
      return;
    }
    if (!Number.isSafeInteger(paymentAmount) || paymentAmount <= 0) {
      setFeedback({ type: 'error', message: 'Saisissez un montant entier supérieur à zéro.' });
      return;
    }
    if (!isValidDate(paidAt)) {
      setFeedback({ type: 'error', message: 'Saisissez une date valide au format AAAA-MM-JJ.' });
      return;
    }

    setFeedback(null);
    setBusy(true);
    try {
      if (isDemoMode) {
        setFeedback({ type: 'success', message: 'Paiement simulé en mode démonstration; aucune donnée n’a été enregistrée sur le serveur.' });
        return;
      }

      await api('/contributions', {
        method: 'POST',
        body: JSON.stringify({
          tontine_id: tontineId,
          period_id: periodId,
          member_id: memberId,
          amount: paymentAmount,
          payment_method: method,
          paid_at: paidAt,
        }),
      });
      await refresh();
      setFeedback({ type: 'success', message: 'Paiement enregistré avec succès.' });
      setAmount('');
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Impossible d’enregistrer le paiement.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 16 }}
      >
        <H1>Nouveau paiement</H1>
        <Muted>Enregistrement d’une cotisation dans une période ouverte.</Muted>
        {tontinesLoading && !tontines.length ? (
          <Card style={{ marginTop: 20 }}><Muted>Chargement de vos tontines…</Muted></Card>
        ) : !tontines.length ? (
          <Card style={{ marginTop: 20 }}>
            <Muted>Créez d’abord une tontine avant d’enregistrer un paiement.</Muted>
            <Button title="Créer une tontine" onPress={() => router.push('/tontines/new')} />
          </Card>
        ) : (
          <Card style={{ marginTop: 20 }}>
          <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 9 }}>Tontine</Text>
          {tontines.map((tontine) => {
            const selected = tontine.id === tontineId;
            return (
              <TouchableOpacity
                key={tontine.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  if (tontine.id !== tontineId) {
                    setTontineId(tontine.id);
                    setFeedback(null);
                  }
                }}
                style={{
                  padding: 12,
                  borderWidth: 1,
                  borderColor: selected ? colors.primary : colors.border,
                  borderRadius: 12,
                  backgroundColor: selected ? colors.paleGreen : colors.surface,
                  marginBottom: 8,
                }}
              >
                <Text style={{ color: selected ? colors.primary : colors.text, fontWeight: '700' }}>
                  {tontine.name}
                </Text>
              </TouchableOpacity>
            );
          })}

          {optionsLoading ? <Muted>Chargement des membres et périodes…</Muted> : null}
          {optionsError ? (
            <>
              <FeedbackMessage message={optionsError} tone="error" />
              <Button title="Réessayer" secondary onPress={() => setReloadKey((value) => value + 1)} />
            </>
          ) : null}

          {!optionsLoading && !optionsError ? (
            <>
              <Field
                label="Rechercher un participant"
                value={memberSearch}
                onChangeText={(value) => {
                  setMemberSearch(value);
                  setMemberId('');
                }}
                placeholder="Nom ou téléphone"
              />
              {selectedMember ? (
                <View style={{ marginBottom: 14 }}>
                  <Pill label={`${selectedMember.name} · sélectionné`} />
                </View>
              ) : matchingMembers.length ? (
                <View style={{ marginTop: -7, marginBottom: 10 }}>
                  {matchingMembers.map((member) => (
                    <TouchableOpacity
                      key={member.id}
                      accessibilityRole="button"
                      onPress={() => {
                        setMemberId(member.id);
                        setMemberSearch(member.name);
                      }}
                      style={{
                        borderWidth: 1,
                        borderColor: colors.border,
                        borderRadius: 12,
                        padding: 11,
                        marginBottom: 7,
                      }}
                    >
                      <Text style={{ color: colors.text, fontWeight: '700' }}>{member.name}</Text>
                      <Muted>{member.phone}</Muted>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <View style={{ marginBottom: 14 }}>
                  <Muted>
                    {members.length ? 'Aucun participant ne correspond à cette recherche.' : 'Aucun participant actif dans cette tontine.'}
                  </Muted>
                </View>
              )}
              <View style={{ marginBottom: 8 }}>
                <Muted>
                  Les participants sont ajoutés lors de la création de la tontine. Sélectionnez ici un membre déjà inscrit.
                </Muted>
              </View>

              <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 9 }}>Période ouverte</Text>
              {periods.length ? (
                periods.map((period) => {
                  const selected = period.id === periodId;
                  return (
                    <TouchableOpacity
                      key={period.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setPeriodId(period.id)}
                      style={{
                        padding: 12,
                        borderWidth: 1,
                        borderColor: selected ? colors.primary : colors.border,
                        borderRadius: 12,
                        backgroundColor: selected ? colors.paleGreen : colors.surface,
                        marginBottom: 8,
                      }}
                    >
                      <Text style={{ color: selected ? colors.primary : colors.text, fontWeight: '700' }}>
                        {period.label}
                      </Text>
                      <Muted>Échéance : {period.dueDate} · Prévu par membre : {period.expectedAmount.toLocaleString('fr-FR')} FCFA</Muted>
                    </TouchableOpacity>
                  );
                })
              ) : (
                <View style={{ marginBottom: 14 }}>
                  <Muted>Aucune période ouverte pour cette tontine. Créez-en une pour pouvoir enregistrer le paiement.</Muted>
                  {!isDemoMode ? (
                    <Button
                      title="Créer une période"
                      secondary
                      onPress={() => router.push({ pathname: '/contributions/period', params: { tontineId } })}
                    />
                  ) : null}
                </View>
              )}

              <Field
                label="Montant payé (FCFA)"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                placeholder="Ex. 10 000"
              />
              <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 9 }}>Mode de paiement</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {paymentMethods.map((option) => {
                  const selected = method === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setMethod(option.value)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        borderRadius: 20,
                        backgroundColor: selected ? colors.primary : colors.background,
                      }}
                    >
                      <Text style={{ color: selected ? '#fff' : colors.text, fontSize: 12, fontWeight: '700' }}>
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Field
                label="Date du paiement"
                value={paidAt}
                onChangeText={setPaidAt}
                placeholder="AAAA-MM-JJ"
              />
              <Button
                title={busy ? 'Enregistrement…' : 'Soumettre le paiement'}
                onPress={submit}
                disabled={busy || optionsLoading || !!optionsError || !selectedMember || !selectedPeriod}
              />
              {feedback ? <FeedbackMessage message={feedback.message} tone={feedback.type} /> : null}
            </>
          ) : null}
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}
