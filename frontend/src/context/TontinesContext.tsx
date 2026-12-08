import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, isDemoMode } from '../services/api';
import { tontines as demoTontines } from '../data/demo';
import { Tontine } from '../types';
import { useAuth } from './AuthContext';

export type NewTontine = {
  name: string;
  description: string;
  type: 'rotative' | 'collective' | 'objective';
  contribution_amount: number;
  frequency: 'daily' | 'weekly' | 'monthly';
  start_date: string;
  additional_members_limit: number;
  duration_months: number;
  members: { full_name: string; phone: string }[];
};

type ApiTontine = {
  id: number | string;
  name: string;
  description?: string | null;
  type: string;
  contribution_amount: number | string;
  frequency: string;
  start_date?: string | null;
  duration_months?: number | string | null;
  additional_members_limit?: number | string | null;
  additional_members_count?: number | string | null;
  status?: string;
  members_count?: number | string;
  members?: {
    id?: number | string;
    full_name?: string;
    phone?: string;
    role?: string;
    status?: string;
  }[];
  collected_amount?: number | string | null;
  expected_amount?: number | string | null;
};

type ApiDashboard = {
  expected_amount: number | string;
  collected_amount: number | string;
  distributed_amount: number | string;
};

export type TontineStats = {
  expected: number;
  collected: number;
  distributed: number;
};

type TontineContextValue = {
  tontines: Tontine[];
  stats: TontineStats;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createTontine: (input: NewTontine) => Promise<void>;
};

const typeLabels: Record<NewTontine['type'], Tontine['type']> = {
  rotative: 'Rotative',
  collective: 'Collective',
  objective: 'À objectif',
};

const frequencyLabels: Record<NewTontine['frequency'], Tontine['frequency']> = {
  daily: 'Quotidienne',
  weekly: 'Hebdomadaire',
  monthly: 'Mensuelle',
};

const Context = createContext<TontineContextValue | null>(null);

function getDemoStats(): TontineStats {
  return {
    expected: demoTontines.reduce((total, item) => total + item.expected, 0),
    collected: demoTontines.reduce((total, item) => total + item.collected, 0),
    distributed: 0,
  };
}

function mapTontine(data: ApiTontine): Tontine {
  const contributionAmount = Number(data.contribution_amount);
  const membersCount = Number(data.members_count ?? data.members?.length ?? 0);
  const additionalMembersCount = Number(
    data.additional_members_count
    ?? data.members?.filter((member) => member.status === 'active' && member.role !== 'manager').length
    ?? 0,
  );
  const expected = Number(data.expected_amount ?? contributionAmount * additionalMembersCount);
  const startDate = data.start_date?.slice(0, 10);
  const [year, month, day] = startDate?.split('-') ?? [];

  return {
    id: String(data.id),
    name: data.name,
    description: data.description ?? '',
    type: typeLabels[data.type as NewTontine['type']] ?? 'Collective',
    contributionAmount,
    frequency: frequencyLabels[data.frequency as NewTontine['frequency']] ?? 'Mensuelle',
    membersCount,
    additionalMembersCount,
    additionalMembersLimit: data.additional_members_limit == null ? undefined : Number(data.additional_members_limit),
    durationMonths: data.duration_months == null ? undefined : Number(data.duration_months),
    participants: data.members
      ?.filter((member) => member.role !== 'manager' && member.status === 'active' && member.id !== undefined)
      .map((member) => ({
        id: String(member.id),
        name: member.full_name ?? 'Participant',
        phone: member.phone ?? '',
        status: 'active',
        role: member.role === 'treasurer' ? 'treasurer' : 'member',
      })),
    collected: Number(data.collected_amount ?? 0),
    expected,
    status: data.status === 'active' ? 'active' : data.status === 'completed' || data.status === 'closed' ? 'completed' : 'paused',
    nextDate: year && month && day ? `${day}/${month}/${year}` : 'À définir',
  };
}

export function TontinesProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [tontines, setTontines] = useState<Tontine[]>(isDemoMode ? demoTontines : []);
  const [stats, setStats] = useState<TontineStats>(getDemoStats);
  const [loading, setLoading] = useState(!isDemoMode);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (authLoading) return;
    if (!user || isDemoMode) {
      setTontines(isDemoMode && user ? demoTontines : []);
      setStats(isDemoMode && user ? getDemoStats() : { expected: 0, collected: 0, distributed: 0 });
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [result, dashboard] = await Promise.all([
        api<{ data: ApiTontine[] }>('/tontines'),
        api<ApiDashboard>('/dashboard'),
      ]);
      setTontines(result.data.map(mapTontine));
      setStats({
        expected: Number(dashboard.expected_amount),
        collected: Number(dashboard.collected_amount),
        distributed: Number(dashboard.distributed_amount),
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de charger les tontines.');
    } finally {
      setLoading(false);
    }
  }, [authLoading, user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createTontine = async (input: NewTontine) => {
    if (isDemoMode) {
      const created = mapTontine({
        ...input,
        id: `demo-${Date.now()}`,
        members_count: input.members.length + 1,
        additional_members_count: input.members.length,
        members: [
          { id: 'demo-manager', full_name: user?.name, phone: user?.phone, role: 'manager', status: 'active' },
          ...input.members.map((member, index) => ({
            id: `demo-member-${index + 1}`,
            full_name: member.full_name,
            phone: member.phone,
            role: 'member',
            status: 'active',
          })),
        ],
        status: 'active',
      });
      setTontines((current) => [created, ...current]);
      setStats((current) => ({ ...current, expected: current.expected + created.expected }));
      return;
    }

    if (!user) throw new Error('Connectez-vous pour créer une tontine.');
    const created = await api<ApiTontine>('/tontines', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    const mapped = mapTontine(created);
    setTontines((current) => [mapped, ...current.filter((item) => item.id !== mapped.id)]);
  };

  return (
    <Context.Provider value={{ tontines, stats, loading, error, refresh, createTontine }}>
      {children}
    </Context.Provider>
  );
}

export function useTontines() {
  const value = useContext(Context);
  if (!value) throw new Error('TontinesProvider manquant');
  return value;
}
