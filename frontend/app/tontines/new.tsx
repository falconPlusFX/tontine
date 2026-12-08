import React, { useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { AppIcon } from '../../src/components/AppIcon';
import { AppText as Text, Button, Card, FeedbackMessage, Field, H1, Muted, Screen } from '../../src/components/UI';
import { NewTontine, useTontines } from '../../src/context/TontinesContext';
import { colors } from '../../src/theme';

const types: { value: NewTontine['type']; title: string; detail: string }[] = [
  { value: 'rotative', title: 'Rotative', detail: 'Un bénéficiaire reçoit la cagnotte à tour de rôle.' },
  { value: 'collective', title: 'Collective', detail: 'Une épargne commune pour tout le groupe.' },
  { value: 'objective', title: 'À objectif', detail: 'Un montant cible à atteindre ensemble.' },
];

const frequencies: { value: NewTontine['frequency']; label: string }[] = [
  { value: 'weekly', label: 'Chaque semaine' },
  { value: 'monthly', label: 'Chaque mois' },
  { value: 'daily', label: 'Chaque jour' },
];

type ParticipantDraft = { id: string; fullName: string; phone: string };

function todayAsDateInput() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function NewTontineScreen() {
  const { createTontine } = useTontines();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<NewTontine['type']>('rotative');
  const [frequency, setFrequency] = useState<NewTontine['frequency']>('monthly');
  const [amount, setAmount] = useState('');
  const [participants, setParticipants] = useState<ParticipantDraft[]>([
    { id: 'participant-1', fullName: '', phone: '' },
  ]);
  const [durationMonths, setDurationMonths] = useState('1');
  const [startDate, setStartDate] = useState(todayAsDateInput);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const contributionAmount = Number(amount);
    const duration = Number(durationMonths);
    const memberInputs = participants.map((participant) => ({
      full_name: participant.fullName.trim(),
      phone: participant.phone.trim(),
    }));
    const [year, month, day] = startDate.split('-').map(Number);
    const parsedDate = new Date(year, month - 1, day);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate)
      && parsedDate.getFullYear() === year
      && parsedDate.getMonth() === month - 1
      && parsedDate.getDate() === day;

    if (!name.trim()) {
      setFeedback({ type: 'error', message: 'Le nom de la tontine est obligatoire.' });
      return;
    }
    if (!Number.isSafeInteger(contributionAmount) || contributionAmount <= 0) {
      setFeedback({ type: 'error', message: 'Saisissez un montant de cotisation entier supérieur à zéro.' });
      return;
    }
    if (memberInputs.length === 0 || memberInputs.length > 120) {
      setFeedback({ type: 'error', message: 'Ajoutez entre 1 et 120 participants.' });
      return;
    }
    if (memberInputs.some((member) => !member.full_name || !member.phone)) {
      setFeedback({ type: 'error', message: 'Renseignez le nom et le téléphone de chaque participant.' });
      return;
    }
    if (new Set(memberInputs.map((member) => member.phone)).size !== memberInputs.length) {
      setFeedback({ type: 'error', message: 'Chaque participant doit avoir un numéro de téléphone différent.' });
      return;
    }
    if (!Number.isSafeInteger(duration) || duration <= 0 || duration > 120) {
      setFeedback({ type: 'error', message: 'Saisissez une durée comprise entre 1 et 120 mois.' });
      return;
    }
    if (type === 'rotative' && memberInputs.length !== duration) {
      setFeedback({ type: 'error', message: 'Pour une tontine rotative, la durée doit être égale au nombre de participants.' });
      return;
    }
    if (!validDate) {
      setFeedback({ type: 'error', message: 'Saisissez une date de début valide au format AAAA-MM-JJ.' });
      return;
    }

    setFeedback(null);
    setBusy(true);
    try {
      await createTontine({
        name: name.trim(),
        description: description.trim(),
        type,
        contribution_amount: contributionAmount,
        frequency,
        start_date: startDate,
        additional_members_limit: memberInputs.length,
        duration_months: duration,
        members: memberInputs,
      });
      setFeedback({ type: 'success', message: 'Tontine créée avec succès. Redirection…' });
      await new Promise<void>((resolve) => setTimeout(resolve, 800));
      router.replace('/(tabs)/tontines');
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'La création de la tontine a échoué.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ marginTop: 8, marginBottom: 8 }}>
          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 }}>
            NOUVEAU GROUPE
          </Text>
          <H1>Créer une tontine</H1>
          <Muted>Définissez les règles de cotisation de votre groupe.</Muted>
        </View>

        <Card>
          <Field
            label="Nom de la tontine"
            value={name}
            onChangeText={setName}
            placeholder="Ex. Solidarité du quartier"
            maxLength={120}
          />
          <Field
            label="Description (facultative)"
            value={description}
            onChangeText={setDescription}
            placeholder="Quel est l’objectif de ce groupe ?"
            multiline
            numberOfLines={3}
            style={{ minHeight: 82, textAlignVertical: 'top' }}
          />

          <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 9 }}>Type de tontine</Text>
          {types.map((option) => {
            const selected = type === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                onPress={() => {
                  setType(option.value);
                  if (option.value === 'rotative') {
                    setFrequency('monthly');
                    setDurationMonths(String(participants.length));
                  }
                }}
                style={{
                  borderWidth: 1,
                  borderColor: selected ? colors.primary : colors.border,
                  backgroundColor: selected ? colors.paleGreen : colors.surface,
                  borderRadius: 14,
                  padding: 13,
                  marginBottom: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>{option.title}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>{option.detail}</Text>
                </View>
                <AppIcon name={selected ? 'check' : 'radio'} size={21} color={selected ? colors.primary : colors.muted} />
              </TouchableOpacity>
            );
          })}

          <Text style={{ color: colors.text, fontWeight: '700', marginTop: 8, marginBottom: 9 }}>
            Fréquence des cotisations
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(type === 'rotative' ? frequencies.filter((option) => option.value === 'monthly') : frequencies).map((option) => {
              const selected = frequency === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  onPress={() => setFrequency(option.value)}
                  style={{
                    backgroundColor: selected ? colors.primary : colors.background,
                    borderRadius: 20,
                    paddingVertical: 10,
                    paddingHorizontal: 13,
                  }}
                >
                  <Text style={{ color: selected ? '#fff' : colors.text, fontSize: 12, fontWeight: '700' }}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={{ height: 14 }} />
          <Field
            label="Montant par cotisation (FCFA)"
            value={amount}
            onChangeText={setAmount}
            placeholder="Ex. 10 000"
            keyboardType="numeric"
          />
          <Field
            label="Date de début"
            value={startDate}
            onChangeText={setStartDate}
            placeholder="AAAA-MM-JJ"
          />
          <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 5 }}>
            Participants ({participants.length})
          </Text>
          <Muted>Ajoutez les personnes qui cotiseront. Le gestionnaire est ajouté séparément.</Muted>
          <View style={{ marginTop: 12 }}>
            {participants.map((participant, index) => (
              <View
                key={participant.id}
                style={{
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 10,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 10 }}>
                    Participant {index + 1}
                  </Text>
                  {participants.length > 1 ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => {
                        const nextParticipants = participants.filter((item) => item.id !== participant.id);
                        setParticipants(nextParticipants);
                        if (type === 'rotative') setDurationMonths(String(nextParticipants.length));
                      }}
                    >
                      <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '700' }}>Retirer</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                <Field
                  label="Nom complet"
                  value={participant.fullName}
                  onChangeText={(fullName) => setParticipants((current) => current.map((item) => (
                    item.id === participant.id ? { ...item, fullName } : item
                  )))}
                  placeholder="Ex. Awa Traoré"
                  maxLength={150}
                />
                <Field
                  label="Téléphone"
                  value={participant.phone}
                  onChangeText={(phone) => setParticipants((current) => current.map((item) => (
                    item.id === participant.id ? { ...item, phone } : item
                  )))}
                  placeholder="Ex. +226 70 00 00 00"
                  keyboardType="phone-pad"
                  maxLength={25}
                />
              </View>
            ))}
          </View>
          <Button
            title="Ajouter un participant"
            secondary
            disabled={busy || participants.length >= 120}
            onPress={() => {
              const nextCount = participants.length + 1;
              setParticipants((current) => [
                ...current,
                { id: `participant-${Date.now()}-${nextCount}`, fullName: '', phone: '' },
              ]);
              if (type === 'rotative') setDurationMonths(String(nextCount));
            }}
          />
          <Field
            label="Durée (mois)"
            value={durationMonths}
            onChangeText={setDurationMonths}
            placeholder="Ex. 10 (maximum 120)"
            keyboardType="numeric"
            maxLength={3}
          />
          {type === 'rotative' ? (
            <Muted>
              Ajoutez tous les participants dès la création. La cagnotte sera remise à un participant après le paiement complet du mois.
            </Muted>
          ) : null}
          <Button
            title={busy ? 'Création en cours…' : 'Créer la tontine'}
            onPress={submit}
            disabled={busy}
          />
          {feedback ? <FeedbackMessage message={feedback.message} tone={feedback.type} /> : null}
        </Card>
      </ScrollView>
    </Screen>
  );
}
