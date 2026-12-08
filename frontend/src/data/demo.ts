import { Contribution, Member, Payout, Tontine, User } from '../types';
export const demoUser: User = { id: 'u1', name: 'Aminata Sawadogo', phone: '+226 70 00 00 00', role: 'manager' };
export const tontines: Tontine[] = [
 { id:'t1', name:'Solidarité du quartier', description:'Épargne rotative entre voisins.', type:'Rotative', contributionAmount:10000, frequency:'Mensuelle', membersCount:12, collected:85000, expected:120000, status:'active', nextDate:'10 nov. 2026' },
 { id:'t2', name:'Projet boutique', description:'Épargne collective pour lancer une activité.', type:'À objectif', contributionAmount:5000, frequency:'Hebdomadaire', membersCount:8, collected:160000, expected:200000, status:'active', nextDate:'08 nov. 2026' },
 { id:'t3', name:'Famille Ouédraogo', description:'Caisse d’entraide familiale.', type:'Collective', contributionAmount:7500, frequency:'Mensuelle', membersCount:10, collected:75000, expected:75000, status:'completed', nextDate:'Terminée' }
];
export const members: Member[] = [
 {id:'m1',name:'Aminata Sawadogo',phone:'+226 70 00 00 00',status:'active',role:'manager'},
 {id:'m2',name:'Moussa Traoré',phone:'+226 76 12 34 56',status:'active',role:'treasurer'},
 {id:'m3',name:'Fatou Kaboré',phone:'+226 65 23 45 67',status:'active',role:'member'},
 {id:'m4',name:'Issa Zongo',phone:'+226 71 23 45 67',status:'pending',role:'member'},
 {id:'m5',name:'Adama Diallo',phone:'+226 70 98 76 54',status:'active',role:'member'}
];
export const contributions: Contribution[] = [
 {id:'c1',memberName:'Moussa Traoré',tontineName:'Solidarité du quartier',amount:10000,date:'02 nov. 2026',method:'orange_money',status:'confirmed'},
 {id:'c2',memberName:'Fatou Kaboré',tontineName:'Solidarité du quartier',amount:5000,date:'01 nov. 2026',method:'cash',status:'confirmed'},
 {id:'c3',memberName:'Adama Diallo',tontineName:'Projet boutique',amount:5000,date:'31 oct. 2026',method:'moov_money',status:'pending'}
];
export const payouts: Payout[] = [
 {id:'p1',beneficiary:'Fatou Kaboré',tontineName:'Solidarité du quartier',amount:120000,date:'10 déc. 2026',status:'planned'},
 {id:'p2',beneficiary:'Moussa Traoré',tontineName:'Projet boutique',amount:80000,date:'25 oct. 2026',status:'paid'}
];
