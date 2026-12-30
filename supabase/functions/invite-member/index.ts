import { createClient } from 'npm:@supabase/supabase-js@2.89.0';
const cors={ 'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS' };
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json'}});
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return json({error:'Método não permitido'},405);
 try{
  const readDefaultKey=(name:string)=>{try{const keys=JSON.parse(Deno.env.get(name)??'{}');return typeof keys.default==='string'?keys.default:null;}catch{return null;}};
  const url=Deno.env.get('SUPABASE_URL'),anon=readDefaultKey('SUPABASE_PUBLISHABLE_KEYS')??Deno.env.get('SUPABASE_ANON_KEY'),serviceKey=readDefaultKey('SUPABASE_SECRET_KEYS')??Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!anon||!serviceKey)return json({error:'Configuração administrativa do Supabase ausente'},500);
  const auth=req.headers.get('Authorization');if(!auth?.startsWith('Bearer '))return json({error:'Autenticação obrigatória'},401);
  const token=auth.slice(7),userClient=createClient(url,anon,{global:{headers:{Authorization:'Bearer '+token}}}),admin=createClient(url,serviceKey);
  const{data:userData,error:userError}=await userClient.auth.getUser(token);if(userError||!userData.user)return json({error:'Sessão inválida'},401);
  const body=await req.json(),organizationId=String(body.organization_id??''),email=String(body.email??'').trim().toLowerCase(),role=String(body.role??''),branchId=body.branch_id?String(body.branch_id):null;
  if(!organizationId||!email||!email.includes('@'))return json({error:'Informe organização e e-mail válidos'},400);
  const allowed=['admin','manager','finance','sales','capturer','workshop','viewer'];if(!allowed.includes(role))return json({error:'Perfil de acesso inválido'},400);
  const{data:caller,error:callerError}=await admin.from('organization_memberships').select('role,is_active').eq('organization_id',organizationId).eq('user_id',userData.user.id).maybeSingle();
  if(callerError||!caller?.is_active||!['owner','admin'].includes(caller.role))return json({error:'Somente proprietário ou administrador pode convidar usuários'},403);
  if(caller.role==='admin'&&role==='admin')return json({error:'Administrador não pode conceder perfil de administrador'},403);
  let branchQuery=admin.from('branches').select('id').eq('organization_id',organizationId).eq('is_active',true);
  if(branchId)branchQuery=branchQuery.eq('id',branchId);
  const{data:branches,error:branchError}=await branchQuery;if(branchError||!branches?.length)return json({error:'Filial inválida ou sem filiais ativas'},400);
  const{data:inviteData,error:inviteError}=await admin.auth.admin.inviteUserByEmail(email,{data:{organization_id:organizationId,invited_role:role}});
  if(inviteError||!inviteData.user)return json({error:inviteError?.message??'Não foi possível criar o convite'},400);
  const newUser=inviteData.user;
  const{error:memberError}=await admin.from('organization_memberships').upsert({organization_id:organizationId,user_id:newUser.id,role,is_active:true},{onConflict:'organization_id,user_id'});
  if(memberError)return json({error:'Convite enviado, mas falhou ao provisionar o perfil: '+memberError.message},500);
  const write=role!=='viewer';
  const rows=branches.map(b=>({organization_id:organizationId,branch_id:b.id,user_id:newUser.id,can_read:true,can_write:write}));
  const{error:branchMemberError}=await admin.from('branch_memberships').upsert(rows,{onConflict:'branch_id,user_id'});
  if(branchMemberError)return json({error:'Convite criado, mas falhou ao provisionar acesso às filiais: '+branchMemberError.message},500);
  return json({success:true,user_id:newUser.id});
 }catch(e){return json({error:e instanceof Error?e.message:'Erro inesperado ao enviar convite'},500);}
});
