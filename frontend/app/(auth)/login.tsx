import React, { useState } from 'react';
import { Link, router } from 'expo-router';
import { AuthLayout } from '../../src/components/AuthLayout';
import { Button, FeedbackMessage, Field, H1, Muted } from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { isDemoMode } from '../../src/services/api';
import { colors } from '../../src/theme';

export default function Login() {
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!phone || !password) {
      setFeedback({ type: 'error', message: 'Renseignez votre téléphone et votre mot de passe.' });
      return;
    }

    setFeedback(null);
    setBusy(true);
    try {
      await login(phone, password);
      setFeedback({ type: 'success', message: 'Connexion réussie. Redirection…' });
      await new Promise<void>((resolve) => setTimeout(resolve, 900));
      router.replace('/(tabs)');
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Connexion impossible. Réessayez.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout showBanner={false}>
      <H1>Ravi de vous revoir</H1>
      <Muted>Connectez-vous pour gérer vos tontines.</Muted>
      <Field
        label="Numéro de téléphone"
        placeholder="+226 70 00 00 00"
        keyboardType="phone-pad"
        value={phone}
        onChangeText={setPhone}
      />
      <Field
        label="Mot de passe"
        placeholder="Votre mot de passe"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <Button title={busy ? 'Connexion…' : 'Se connecter'} onPress={submit} disabled={busy} />
      {feedback ? <FeedbackMessage message={feedback.message} tone={feedback.type} /> : null}
      <Muted>
        {isDemoMode
          ? 'Mode démonstration : utilisez un numéro et un mot de passe quelconques.'
          : 'Accès sécurisé à votre espace de gestion.'}
      </Muted>
      <Link href="/(auth)/register" style={{ color: colors.primary, fontWeight: '700', marginTop: 22 }}>
        Créer un compte
      </Link>
    </AuthLayout>
  );
}
