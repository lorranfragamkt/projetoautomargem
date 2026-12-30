import{createContext,useContext,useEffect,useMemo,useState,type ReactNode}from'react';import{listOrganizations,listBranches}from'../services/settingsService';import type{Organization,Branch}from'../types/database';
interface TenantValue{organizations:Organization[];branches:Branch[];organization:Organization|null;branch:Branch|null;setOrganizationId:(id:string)=>void;setBranchId:(id:string)=>void;loading:boolean;consolidated:boolean;setConsolidated:(value:boolean)=>void}
const C=createContext<TenantValue|undefined>(undefined);
export function TenantProvider({children}:{children:ReactNode}){const[organizations,setOrganizations]=useState<Organization[]>([]),[organizationId,setOrganizationIdState]=useState(''),[branchId,setBranchId]=useState(''),[branches,setBranches]=useState<Branch[]>([]),[loading,setLoading]=useState(true),[consolidated,setConsolidated]=useState(true);
useEffect(()=>{let ok=true;listOrganizations().then(x=>{if(ok){setOrganizations(x);setOrganizationIdState(x[0]?.id??'');}}).catch(()=>setOrganizations([])).finally(()=>{if(ok)setLoading(false);});return()=>{ok=false;};},[]);
useEffect(()=>{if(!organizationId)return;let ok=true;listBranches(organizationId).then(x=>{if(ok){setBranches(x);setBranchId(old=>x.some(b=>b.id===old)?old:x[0]?.id??'');}}).catch(()=>setBranches([]));return()=>{ok=false;};},[organizationId]);
const organization=organizations.find(x=>x.id===organizationId)??null,branch=branches.find(x=>x.id===branchId)??null;
const value=useMemo(()=>({organizations,branches,organization,branch,setOrganizationId:(id:string)=>{setOrganizationIdState(id);setConsolidated(true);},setBranchId,loading,consolidated,setConsolidated}),[organizations,branches,organization,branch,loading,consolidated]);
return <C.Provider value={value}>{children}</C.Provider>;}
export function useTenant(){const v=useContext(C);if(!v)throw new Error('useTenant deve ser usado dentro de TenantProvider');return v;}
