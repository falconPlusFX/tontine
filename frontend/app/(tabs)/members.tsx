import React, { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { AppText as Text, Button, Card, FeedbackMessage, Field, H1, Muted, Pill, Screen } from '../../src/components/UI';
import { members as demoMembers } from '../../src/data/demo';
import { useAuth } from '../../src/context/AuthContext';
import { useTontines } from '../../src/context/TontinesContext';
import { api, isDemoMode } from '../../src/services/api';
import { colors } from '../../src/theme';

type MemberRow = {
  id: string;
  tontineId: string;
  tontineName: string;
  name: string;
  phone: string;
  role: string;
  status: string;
  canManage: boolean;
};
type ApiMember = { id: number | string; user_id?: number | string | null; full_name: string; phone: string; role: string; status: string };

export default function Members() {
  const { tontines, loading: tontinesLoading, error: tontinesError } = useTontines();
  const { user } = useAuth();
  const [rows, setRows] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: '', phone: '' });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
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
          if (active) {
            setRows(demoMembers.filter((member) => member.role !== 'manager').map((member) => ({
              id: member.id,
              tontineId: 'demo',
              tontineName: 'Tontine de démonstration',
              name: member.name,
              phone: member.phone,
              role: member.role,
              status: member.status,
              canManage: false,
            })));
          }
          return;
        }
        const results = await Promise.all(tontines.map(async (tontine) => {
          const response = await api<{ data: ApiMember[] }>(`/tontines/${tontine.id}/members`);
          const canManage = user?.role === 'platform_admin' || response.data.some((member) => (
            ['manager', 'treasurer'].includes(member.role) && String(member.user_id ?? '') === user?.id
          ));
          return response.data
            .filter((member) => member.role !== 'manager')
            .map((member) => ({
              id: String(member.id),
              tontineId: tontine.id,
              tontineName: tontine.name,
              name: member.full_name,
              phone: member.phone,
              role: member.role,
              status: member.status,
              canManage,
            }));
        }));
        if (active) setRows(results.flat());
      } catch (requestError) {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Impossible de charger les membres.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [tontines, tontinesLoading, tontinesError, user?.id, reloadKey]));

  const saveMember = async (member: MemberRow) => {
    setBusyId(member.id);
    setError(null);
    try {
      if (!isDemoMode) {
        await api(`/tontines/${member.tontineId}/members/${member.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ full_name: draft.name.trim(), phone: draft.phone.trim() }),
        });
      }
      setEditingId(null);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de modifier ce membre.');
    } finally {
      setBusyId(null);
    }
  };

  const changeStatus = async (member: MemberRow) => {
    const status = member.status === 'active' ? 'suspended' : 'active';
    setBusyId(member.id);
    setError(null);
    try {
      if (!isDemoMode) {
        await api(`/tontines/${member.tontineId}/members/${member.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        });
      }
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de modifier le statut du membre.');
    } finally {
      setBusyId(null);
    }
  };

  const deleteMember = async (member: MemberRow) => {
    setBusyId(member.id);
    setError(null);
    try {
      if (!isDemoMode) {
        await api(`/tontines/${member.tontineId}/members/${member.id}`, { method: 'DELETE' });
      }
      setRows((current) => current.filter((row) => row.id !== member.id));
      setConfirmDeleteId(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de supprimer ce membre.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Screen>
      <H1>Membres</H1>
      <Muted>Participants et rôles de vos tontines. Les gestionnaires ne figurent pas dans cette liste.</Muted>
      {error ? <FeedbackMessage message={error} tone="error" /> : null}
      {loading ? <Muted>Chargement des membres…</Muted> : null}
      {!loading && rows.length === 0 ? <Muted>Aucun participant à afficher.</Muted> : null}
      <ScrollView style={{ marginTop: 18 }}>
        {rows.map((member) => {
          const canManage = member.canManage;
          const isEditing = editingId === member.id;
          return (
            <Card key={`${member.tontineId}-${member.id}`}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>{member.name}</Text>
                <Pill
                  label={member.status === 'active' ? 'Actif' : member.status === 'pending' ? 'En attente' : 'Suspendu'}
                  tone={member.status === 'active' ? 'green' : member.status === 'pending' ? 'yellow' : 'gray'}
                />
              </View>
              <Muted>{member.phone}</Muted>
              <Muted>{member.tontineName}</Muted>
              <Text style={{ color: colors.primary, fontWeight: '700', marginTop: 8 }}>
                {member.role === 'treasurer' ? 'Trésorier' : 'Membre'}
              </Text>
              {isEditing ? (
                <View style={{ marginTop: 12 }}>
                  <Field label="Nom complet" value={draft.name} onChangeText={(name) => setDraft((current) => ({ ...current, name }))} />
                  <Field label="Téléphone" value={draft.phone} onChangeText={(phone) => setDraft((current) => ({ ...current, phone }))} keyboardType="phone-pad" />
                  <Button title="Enregistrer" disabled={busyId === member.id} onPress={() => void saveMember(member)} />
                  <Button title="Annuler" secondary onPress={() => setEditingId(null)} />
                </View>
              ) : canManage ? (
                <View style={{ marginTop: 8 }}>
                  <Button
                    title="Modifier"
                    secondary
                    onPress={() => {
                      setDraft({ name: member.name, phone: member.phone });
                      setEditingId(member.id);
                    }}
                  />
                  <Button
                    title={member.status === 'active' ? 'Suspendre' : 'Réactiver'}
                    secondary
                    disabled={busyId === member.id}
                    onPress={() => void changeStatus(member)}
                  />
                  {confirmDeleteId === member.id ? (
                    <>
                      <Muted>Un membre avec un historique financier ne peut pas être supprimé. Confirmez-vous ?</Muted>
                      <Button title="Confirmer la suppression" disabled={busyId === member.id} onPress={() => void deleteMember(member)} />
                      <Button title="Annuler" secondary onPress={() => setConfirmDeleteId(null)} />
                    </>
                  ) : (
                    <Button title="Supprimer" secondary disabled={busyId === member.id} onPress={() => setConfirmDeleteId(member.id)} />
                  )}
                </View>
              ) : null}
            </Card>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
