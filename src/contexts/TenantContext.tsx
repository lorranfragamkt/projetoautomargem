import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import {dataMode} from '../lib/supabase';
import {listOrganizations} from '../services/organizationService';
import type {Organization,Branch} from '../types/database';
interface TenantValue{organizations:Organization[];branches:Branch[];organization:Organization|null;branch:Branch|null;setOrganizationId:(id:string)=>void;setBranchId:(id:string)=>void;loading:boolean;consolidated:boolean;setConsolidated:(value:boolean)=>void}
const TenantContext=createContext<TenantValue|undefined>(undefined);
export function TenantProvider({children}:{children:ReactNode}){
 const [organizations,setOrganizations]=useState<Organization[]>([]);const [organizationId,setOrganizationId]=useState('');const [branchId,setBranchId]=useState('');const [branches,setBranches]=useState<Branch[]>([]);const [loading,setLoading]=useState(true);const [consolidated,setConsolidated]=useState(true);
 useEffect(()=>{let active=true;listOrganizations().then(items=>{if(!active)return;setOrganizations(items);setOrganizationId(items[0]?.id??'');if(dataMode==='demo'&&items[0]){setBranches([{id:'demo-branch',organization_id:items[0].id,name:'Matriz',is_active:true}]);setBranchId('demo-branch');}}).catch(()=>setOrganizations([])).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
 const organization=organizations.find(x=>x.id===organizationId)??null;const branch=branches.find(x=>x.id===branchId)??null;
 const value=useMemo(()=>({organizations,branches,organization,branch,setOrganizationId:(id:string)=>{setOrganizationId(id);setConsolidated(true);},setBranchId,loading,consolidated,setConsolidated}),[organizations,branches,organization,branch,loading,consolidated]);
 return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
}
export function useTenant(){const value=useContext(TenantContext);if(!value)throw new Error('useTenant deve ser usado dentro de TenantProvider');return value;}
