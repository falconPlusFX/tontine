import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { demoUser } from '../data/demo';
import { User } from '../types';
import { isDemoMode, api, setAuthToken } from '../services/api';
type AuthValue = { user: User|null; loading: boolean; login:(phone:string,password:string)=>Promise<void>; register:(name:string,phone:string,password:string)=>Promise<void>; logout:()=>Promise<void> };
const Context = createContext<AuthValue | null>(null);
export function AuthProvider({children}:{children:React.ReactNode}) {
 const [user,setUser]=useState<User|null>(null); const [loading,setLoading]=useState(true);
 useEffect(()=>{ (async()=>{ const raw=await AsyncStorage.getItem('tontine_user'); if(raw){const parsed=JSON.parse(raw);setUser(parsed.user);setAuthToken(parsed.token||null);} setLoading(false); })(); },[]);
 const login=async(phone:string,password:string)=>{ if(isDemoMode){setUser(demoUser);await AsyncStorage.setItem('tontine_user',JSON.stringify({user:demoUser,token:'demo-token'}));return;} const r=await api<{user:User;token:string}>('/auth/login',{method:'POST',body:JSON.stringify({phone,password})});setUser(r.user);setAuthToken(r.token);await AsyncStorage.setItem('tontine_user',JSON.stringify(r)); };
 const register=async(name:string,phone:string,password:string)=>{if(isDemoMode){const u={...demoUser,name,phone};setUser(u);await AsyncStorage.setItem('tontine_user',JSON.stringify({user:u,token:'demo-token'}));return;} const r=await api<{user:User;token:string}>('/auth/register',{method:'POST',body:JSON.stringify({name,phone,password,password_confirmation:password})});setUser(r.user);setAuthToken(r.token);await AsyncStorage.setItem('tontine_user',JSON.stringify(r));};
 const logout=async()=>{setUser(null);setAuthToken(null);await AsyncStorage.removeItem('tontine_user');};
 return <Context.Provider value={{user,loading,login,register,logout}}>{children}</Context.Provider>;
}
export function useAuth(){const value=useContext(Context);if(!value)throw new Error('AuthProvider manquant');return value;}
