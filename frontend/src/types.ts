export type Role = 'member' | 'manager' | 'treasurer' | 'platform_admin';
export type PaymentMethod = 'cash' | 'orange_money' | 'moov_money' | 'other';
export type TontineStatus = 'active' | 'completed' | 'paused';
export interface User { id: string; name: string; phone: string; role: Role; }
export interface Member { id: string; name: string; phone: string; status: 'active'|'pending'; role: Role; }
export interface Tontine {
  id: string; name: string; description: string; type: 'Rotative'|'Collective'|'À objectif';
  contributionAmount: number; frequency: 'Quotidienne'|'Hebdomadaire'|'Mensuelle'; membersCount: number;
  additionalMembersCount?: number; additionalMembersLimit?: number; durationMonths?: number;
  collected: number; expected: number; status: TontineStatus; nextDate: string;
  participants?: Member[];
}
export interface Contribution {
  id: string; memberName: string; tontineName: string; amount: number; date: string;
  method: PaymentMethod; status: 'confirmed'|'pending'|'reversed';
}
export interface Payout { id: string; beneficiary: string; tontineName: string; amount: number; date: string; status: 'planned'|'paid'; }
