import React, { useState } from 'react';
import { Link, router } from 'expo-router';
import { AuthLayout } from '../../src/components/AuthLayout';
import { AppText as Text, Button, FeedbackMessage, Field, H1, Muted } from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { colors } from '../../src/theme';

export default function Register() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name || !phone || password.length < 8) {
      setFeedback({ type: 'error', message: 'Nom, téléphone et mot de passe de 8 caractères minimum sont requis.' });
      return;
    }

    setFeedback(null);
    setBusy(true);
    try {
      await register(name, phone, password);
      setFeedback({ type: 'success', message: 'Compte créé avec succès. Redirection…' });
      await new Promise<void>((resolve) => setTimeout(resolve, 900));
      router.replace('/(tabs)');
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Inscription impossible. Réessayez.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <H1>Créer votre compte</H1>
      <Muted>Rejoignez et gérez vos tontines.</Muted>
      <Field label="Nom complet" value={name} onChangeText={setName} placeholder="Ex. Awa Traoré" />
      <Field label="Téléphone" value={phone} onChangeText={setPhone} placeholder="+226…" keyboardType="phone-pad" />
      <Field
        label="Mot de passe"
        value={password}
        onChangeText={setPassword}
        placeholder="8 caractères minimum"
        secureTextEntry
      />
      <Button title={busy ? 'Création du compte…' : 'Créer mon compte'} onPress={submit} disabled={busy} />
      {feedback ? <FeedbackMessage message={feedback.message} tone={feedback.type} /> : null}
      <Text style={{ textAlign: 'center', marginTop: 22, color: colors.muted }}>
        Déjà inscrit ?{' '}
        <Link href="/(auth)/login" style={{ color: colors.primary, fontWeight: '700' }}>
          Se connecter
        </Link>
      </Text>
    </AuthLayout>
  );
}
