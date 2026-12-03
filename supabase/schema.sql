-- =====================================================================
-- Árbol de Problemas - Esquema Supabase (Zero-Knowledge + K-anonimato)
-- Ejecutar en: Supabase > SQL Editor > New query > Run  (es idempotente)
--
-- ANTES: Authentication > Providers > habilitar "Anonymous sign-ins".
-- Cada dispositivo recibe una identidad anónima; solo ese dispositivo puede
-- leer/modificar los casos que subió. Nadie puede listar casos ajenos.
-- Las estadísticas salen únicamente de la función estadisticas_red() (k=5).
-- =====================================================================

create table if not exists public.casos_nube (
  id         uuid primary key default gen_random_uuid(),
  case_id    text not null,
  region     text not null,
  categoria  text not null,
  fecha      text not null,
  estado     text,
  datos_cifrados      jsonb,   -- {iv, ciphertext}: ilegible para el servidor
  documentos_cifrados jsonb,   -- adjuntos cifrados en el dispositivo
  owner_id   uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Por si la tabla ya existía con menos columnas:
alter table public.casos_nube add column if not exists estado text;
alter table public.casos_nube add column if not exists documentos_cifrados jsonb;
alter table public.casos_nube add column if not exists owner_id uuid default auth.uid();
alter table public.casos_nube add column if not exists updated_at timestamptz not null default now();

-- Necesario para el upsert por case_id.
-- Si falla por duplicados de pruebas anteriores, limpiar antes:  truncate public.casos_nube;
create unique index if not exists casos_nube_case_id_key on public.casos_nube (case_id);

create or replace function public.tg_casos_nube_updated()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists casos_nube_updated on public.casos_nube;
create trigger casos_nube_updated before update on public.casos_nube
  for each row execute function public.tg_casos_nube_updated();

-- ---------- Row Level Security ----------
alter table public.casos_nube enable row level security;

-- Se eliminan las políticas abiertas de pruebas anteriores.
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname='public' and tablename='casos_nube'
  loop execute format('drop policy %I on public.casos_nube', p.policyname); end loop;
end $$;

create policy casos_insert_propios on public.casos_nube
  for insert to authenticated with check (owner_id = auth.uid());
create policy casos_update_propios on public.casos_nube
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy casos_select_propios on public.casos_nube
  for select to authenticated using (owner_id = auth.uid());
-- (sin DELETE: el borrado local no elimina el respaldo en la nube)

-- ---------- Estadísticas con K-anonimato (k = 5) ----------
-- Devuelve conteos; los grupos con menos de 5 casos se devuelven como null
-- ("Agrupado (<5)"). Nunca devuelve filas individuales.
create or replace function public.estadisticas_red()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total', (select case when count(*) >= 5 then count(*) end from casos_nube),
    'por_region', coalesce((
      select jsonb_agg(jsonb_build_object('nombre', region,
               'cantidad', case when n >= 5 then n end) order by region)
      from (select region, count(*) n from casos_nube group by region) t), '[]'::jsonb),
    'por_categoria', coalesce((
      select jsonb_agg(jsonb_build_object('nombre', categoria,
               'cantidad', case when n >= 5 then n end) order by categoria)
      from (select categoria, count(*) n from casos_nube group by categoria) t), '[]'::jsonb)
  );
$$;

revoke all on function public.estadisticas_red() from public;
grant execute on function public.estadisticas_red() to anon, authenticated;
