import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText as Text, Button, Card, FeedbackMessage, Field, H1, Muted, Screen } from '../../src/components/UI';
import { api, isDemoMode } from '../../src/services/api';
import { useTontines } from '../../src/context/TontinesContext';
import { colors } from '../../src/theme';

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

export default function NewContributionPeriod() {
  const params = useLocalSearchParams<{ tontineId?: string | string[] }>();
  const tontineId = Array.isArray(params.tontineId) ? params.tontineId[0] : params.tontineId ?? '';
  const { tontines } = useTontines();
  const tontine = tontines.find((item) => item.id === tontineId);
  const [dueDate, setDueDate] = useState(todayAsDateInput);
  const [label, setLabel] = useState(`Période du ${todayAsDateInput()}`);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!tontine) {
      setFeedback({ type: 'error', message: 'Tontine introuvable. Revenez au paiement et sélectionnez une tontine.' });
      return;
    }
    if (!label.trim()) {
      setFeedback({ type: 'error', message: 'Le nom de la période est obligatoire.' });
      return;
    }
    if (!isValidDate(dueDate)) {
      setFeedback({ type: 'error', message: 'Saisissez une date valide au format AAAA-MM-JJ.' });
      return;
    }

    setFeedback(null);
    setBusy(true);
    try {
      if (isDemoMode) {
        setFeedback({ type: 'error', message: 'La création de périodes nécessite une connexion au serveur.' });
        return;
      }

      await api(`/tontines/${tontineId}/periods`, {
        method: 'POST',
        body: JSON.stringify({ label: label.trim(), due_date: dueDate }),
      });
      setFeedback({ type: 'success', message: 'Période créée. Revenez au paiement pour la sélectionner.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Impossible de créer la période.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <H1>Nouvelle période</H1>
      <Muted>Créez une période ouverte avant d’enregistrer le paiement.</Muted>
      <Card style={{ marginTop: 20 }}>
        {tontine ? (
          <>
            <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 5 }}>{tontine.name}</Text>
            <Muted>
              Le montant prévu sera repris de la cotisation définie pour cette tontine :{' '}
              {tontine.contributionAmount.toLocaleString('fr-FR')} FCFA par membre.
            </Muted>
          </>
        ) : (
          <FeedbackMessage message="Tontine introuvable. Revenez au paiement et sélectionnez une tontine." tone="error" />
        )}
        <Field
          label="Nom de la période"
          value={label}
          onChangeText={setLabel}
          placeholder="Ex. Cotisation de décembre"
          maxLength={100}
        />
        <Field
          label="Date d’échéance"
          value={dueDate}
          onChangeText={setDueDate}
          placeholder="AAAA-MM-JJ"
        />
        <Button
          title={busy ? 'Création…' : 'Créer la période'}
          onPress={submit}
          disabled={busy || !tontine || isDemoMode}
        />
        {feedback ? <FeedbackMessage message={feedback.message} tone={feedback.type} /> : null}
        {feedback?.type === 'success' ? (
          <Button title="Retour au paiement" secondary onPress={() => router.back()} />
        ) : null}
      </Card>
    </Screen>
  );
}
