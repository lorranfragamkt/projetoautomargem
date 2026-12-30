import{createContext,useContext,useEffect,useMemo,useState,type ReactNode}from'react';import type{Session,User}from'@supabase/supabase-js';import{dataMode,supabase}from'../lib/supabase';
interface AuthValue{user:User|null;session:Session|null;loading:boolean;signIn:(email:string,password:string)=>Promise<void>;signUp:(email:string,password:string)=>Promise<boolean>;signOut:()=>Promise<void>}
const C=createContext<AuthValue|undefined>(undefined);
export function AuthProvider({children}:{children:ReactNode}){const[session,setSession]=useState<Session|null>(null),[loading,setLoading]=useState(true);
useEffect(()=>{if(dataMode==='demo'){setLoading(false);return;}let alive=true;supabase!.auth.getSession().then(({data})=>{if(alive){setSession(data.session);setLoading(false);}});const{data:{subscription}}=supabase!.auth.onAuthStateChange((_event,next)=>{setSession(next);setLoading(false);});return()=>{alive=false;subscription.unsubscribe();};},[]);
const value=useMemo<AuthValue>(()=>({user:session?.user??null,session,loading,
signIn:async(email,password)=>{if(!supabase)throw new Error('Supabase não configurado.');const{error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;},
signUp:async(email,password)=>{if(!supabase)throw new Error('Supabase não configurado.');const{data,error}=await supabase.auth.signUp({email,password});if(error)throw error;return Boolean(data.session);},
signOut:async()=>{if(supabase)await supabase.auth.signOut();setSession(null);}}),[session,loading]);
return <C.Provider value={value}>{children}</C.Provider>;}
export function useAuth(){const v=useContext(C);if(!v)throw new Error('useAuth deve ser usado dentro de AuthProvider');return v;}
