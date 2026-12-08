import React from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { AppIcon } from '../../src/components/AppIcon';
import { AppText as Text, Button, Card, H1, Muted, Pill, Screen } from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { isDemoMode } from '../../src/services/api';
import { colors } from '../../src/theme';

function PreferenceRow({ icon, label, value }: { icon: 'notifications' | 'security' | 'language' | 'phone'; label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderTopWidth: 1, borderTopColor: colors.border }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: colors.paleGreen, alignItems: 'center', justifyContent: 'center' }}>
        <AppIcon name={icon} size={19} color={colors.primary} />
      </View>
      <Text style={{ flex: 1, color: colors.text, fontWeight: '600', marginLeft: 12 }}>{label}</Text>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{value}</Text>
      <AppIcon name="chevronRight" size={18} color={colors.muted} style={{ marginLeft: 5 }} />
    </View>
  );
}

export default function Profile() {
  const { user, logout } = useAuth();
  const leave = async () => {
    await logout();
    router.replace('/(auth)/login');
  };
  const initials = user?.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() ?? 'T';

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>
          VOTRE COMPTE
        </Text>
        <H1>Profil</H1>
        <Muted>Informations personnelles et préférences.</Muted>

        <Card style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 62, height: 62, borderRadius: 22, backgroundColor: colors.paleGreen, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.primary, fontSize: 20, fontWeight: '800' }}>{initials}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 15 }}>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>{user?.name ?? 'Gestionnaire'}</Text>
            <Muted>{user?.phone ?? 'Aucun téléphone renseigné'}</Muted>
          </View>
          <Pill label="Gestionnaire" />
        </Card>

        <Card>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800', marginBottom: 13 }}>Préférences</Text>
          <PreferenceRow icon="notifications" label="Notifications" value="Activées" />
          <PreferenceRow icon="security" label="Sécurité du compte" value="Protégé" />
          <PreferenceRow icon="language" label="Devise" value="XOF · FCFA" />
          <PreferenceRow icon="phone" label="Connexion" value={isDemoMode ? 'Démonstration' : 'API active'} />
        </Card>

        <Button title="Se déconnecter" onPress={leave} secondary />
      </ScrollView>
    </Screen>
  );
}
