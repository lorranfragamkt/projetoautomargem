import{requireSupabase,dataMode}from'../lib/supabase';import type{OrgRole}from'../types/database';import type{Branch,Organization}from'../types/database';
export interface ExpenseCategory{id:string;organization_id:string;name:string;is_system:boolean;is_active:boolean}
export async function listOrganizations():Promise<Organization[]>{if(dataMode==='demo')return[{id:'demo-org',name:'Loja Demonstração',slug:'demo',created_at:new Date().toISOString()}];const{data,error}=await requireSupabase().from('organizations').select('*').order('created_at');if(error)throw error;return(data??[])as Organization[];}
export async function listBranches(org:string):Promise<Branch[]>{if(dataMode==='demo')return[{id:'demo-branch',organization_id:org,name:'Matriz',is_active:true}];const{data,error}=await requireSupabase().from('branches').select('*').eq('organization_id',org).eq('is_active',true).order('name');if(error)throw error;return(data??[])as Branch[];}
export async function createBranch(org:string,name:string):Promise<Branch>{if(dataMode==='demo')return{id:crypto.randomUUID(),organization_id:org,name,is_active:true};const{data,error}=await requireSupabase().from('branches').insert({organization_id:org,name}).select('*').single();if(error)throw error;return data as Branch;}
export async function listCategories(org:string):Promise<ExpenseCategory[]>{if(dataMode==='demo')return[{id:'demo-prep',organization_id:org,name:'Preparação',is_system:true,is_active:true},{id:'demo-maint',organization_id:org,name:'Manutenção',is_system:true,is_active:true},{id:'demo-doc',organization_id:org,name:'Documentação',is_system:true,is_active:true}];const{data,error}=await requireSupabase().from('expense_categories').select('*').eq('organization_id',org).eq('is_active',true).order('name');if(error)throw error;return(data??[])as ExpenseCategory[];}
export async function createCategory(org:string,name:string):Promise<ExpenseCategory>{if(dataMode==='demo')return{id:crypto.randomUUID(),organization_id:org,name,is_system:false,is_active:true};const{data,error}=await requireSupabase().from('expense_categories').insert({organization_id:org,name,is_system:false}).select('*').single();if(error)throw error;return data as ExpenseCategory;}
export async function listMembers(org:string){if(dataMode==='demo')return[{user_id:'demo-user',role:'owner',is_active:true}];const{data,error}=await requireSupabase().from('organization_memberships').select('user_id,role,is_active,created_at').eq('organization_id',org);if(error)throw error;return data??[];}

export async function inviteOrganizationMember(input:{organizationId:string;email:string;role:OrgRole;branchId?:string}):Promise<void>{
 if(dataMode==='demo')throw new Error('Convites reais exigem Supabase configurado e a Edge Function invite-member implantada.');
 const{data,error}=await requireSupabase().functions.invoke('invite-member',{body:{organization_id:input.organizationId,email:input.email,role:input.role,branch_id:input.branchId??null}});
 if(error)throw error;if(data?.error)throw new Error(String(data.error));
}
export async function updateOrganizationMember(org:string,userId:string,role:OrgRole,active:boolean):Promise<void>{
 if(dataMode==='demo')throw new Error('A administração de membros exige Supabase configurado.');
 const{error}=await requireSupabase().rpc('manage_org_member',{p_org:org,p_user:userId,p_role:role,p_active:active});if(error)throw error;
}
