-- Storage paths: <organization_uuid>/<branch_uuid>/<entity>/<filename>.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('auto-margem-documents','auto-margem-documents',false,20971520,
 array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do update set public=false,file_size_limit=20971520,allowed_mime_types=excluded.allowed_mime_types;

create or replace function public.can_access_storage_path(p_name text,p_write boolean default false)
returns boolean language plpgsql stable security definer set search_path=public,storage as $$
declare parts text[]; v_org uuid; v_branch uuid;
begin
 parts:=storage.foldername(p_name);
 if coalesce(array_length(parts,1),0)<2 then return false; end if;
 begin v_org:=parts[1]::uuid; v_branch:=parts[2]::uuid; exception when others then return false; end;
 return public.can_access_branch(v_org,v_branch,p_write);
end $$;

drop policy if exists "auto_margem_select" on storage.objects;
drop policy if exists "auto_margem_insert" on storage.objects;
drop policy if exists "auto_margem_update" on storage.objects;
drop policy if exists "auto_margem_delete" on storage.objects;
create policy auto_margem_select on storage.objects for select to authenticated
 using(bucket_id='auto-margem-documents' and public.can_access_storage_path(name,false));
create policy auto_margem_insert on storage.objects for insert to authenticated
 with check(bucket_id='auto-margem-documents' and public.can_access_storage_path(name,true));
create policy auto_margem_update on storage.objects for update to authenticated
 using(bucket_id='auto-margem-documents' and public.can_access_storage_path(name,true))
 with check(bucket_id='auto-margem-documents' and public.can_access_storage_path(name,true));
create policy auto_margem_delete on storage.objects for delete to authenticated
 using(bucket_id='auto-margem-documents' and public.can_access_storage_path(name,true));
