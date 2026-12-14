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
