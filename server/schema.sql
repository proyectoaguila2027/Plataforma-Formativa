-- Only the campus API can call these operations. No names, notes, or raw invitation codes.
create table if not exists public.aguila_avance (
  perfil text primary key check (perfil ~ '^[0-9a-f]{24}$'),
  completados smallint not null check (completados between 0 and 6),
  actualizado timestamptz not null default now()
);
create table if not exists public.aguila_recursos (
  modulo text primary key check (modulo ~ '^m[1-6]$'),
  url text not null default '' check (char_length(url)<=1500),
  meeting text not null default '' check (char_length(meeting)<=1500),
  actualizado timestamptz not null default now()
);
alter table public.aguila_avance enable row level security;
alter table public.aguila_recursos enable row level security;
revoke all on table public.aguila_avance, public.aguila_recursos from public, anon, authenticated;
grant select, insert, update, delete on public.aguila_avance, public.aguila_recursos to service_role;

create or replace function public.aguila_avanzar(p_perfil text, p_total integer)
returns integer language sql security invoker set search_path = ''
as $$
  insert into public.aguila_avance (perfil,completados) values (p_perfil,p_total)
  on conflict (perfil) do update set
    completados=greatest(excluded.completados, aguila_avance.completados),
    actualizado=case when excluded.completados>aguila_avance.completados then now() else aguila_avance.actualizado end
  returning completados::integer;
$$;
revoke all on function public.aguila_avanzar(text,integer) from public, anon, authenticated;
grant execute on function public.aguila_avanzar(text,integer) to service_role;
notify pgrst, 'reload schema';

create table if not exists public.aguila_alumnos (
 perfil text primary key check (perfil ~ '^[0-9a-f]{24}$'),
 alias text not null check (char_length(alias) between 2 and 32),
 estado text not null check (estado in ('pendiente','activo','rechazado','revocado')),
 creado timestamptz not null default now(),
 vence timestamptz not null default now()+interval '180 days',
 origen text
);
alter table public.aguila_alumnos enable row level security;
revoke all on public.aguila_alumnos from public,anon,authenticated;
grant select,insert,update on public.aguila_alumnos to service_role;
create index if not exists aguila_solicitudes_fecha on public.aguila_alumnos(creado);
create or replace function public.aguila_solicitar(p_perfil text,p_alias text,p_origen text)
returns boolean language plpgsql security invoker set search_path=''
as $$
begin
 perform pg_advisory_xact_lock(289134495);
 if (select count(*) from public.aguila_alumnos where creado>now()-interval '10 minutes' and origen=p_origen)>=8
 or (select count(*) from public.aguila_alumnos where creado>now()-interval '10 minutes' and origen is not null)>=150 then
 return false;
 end if;
 update public.aguila_alumnos set origen=null where origen is not null and creado<now()-interval '10 minutes';
 insert into public.aguila_alumnos(perfil,alias,estado,origen) values(p_perfil,p_alias,'pendiente',p_origen);
 return true;
end;
$$;
revoke all on function public.aguila_solicitar(text,text,text) from public,anon,authenticated;
grant execute on function public.aguila_solicitar(text,text,text) to service_role;
notify pgrst,'reload schema';
