-- ═══════════════════════════════════════════════════════════════════════════
--  Bonho · Lluvia de ideas — Esquema búnker
--  Pégalo entero en el SQL Editor de Supabase y ejecútalo.
--
--  MODELO DE ACCESO
--  ────────────────
--  El navegador NO habla con Supabase. Ni con la clave anon. No la tiene.
--  Todo pasa por las funciones serverless de /api, que usan `service_role`.
--
--  Por eso todas las tablas tienen RLS activo y CERO políticas: el estado de
--  reposo correcto es "nadie entra". `service_role` salta RLS por diseño, que
--  es exactamente lo que queremos para el servidor y nadie más.
--
--  Añadimos además REVOKE explícito sobre anon/authenticated (defensa en
--  profundidad): si mañana alguien activa una política por error, los GRANTs
--  siguen negando el acceso.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1. Ideas ────────────────────────────────────────────────────────────────
create table if not exists public.ideas (
  id                      uuid primary key default gen_random_uuid(),
  created_at              timestamptz not null default now(),
  title                   text not null,
  description             text,
  audio_path              text,
  audio_duration_seconds  integer,
  author_name             text,
  author_department       text,
  status                  text not null default 'nueva',

  constraint ideas_title_len       check (char_length(title) between 3 and 120),
  constraint ideas_description_len check (description is null or char_length(description) between 1 and 4000),
  constraint ideas_author_len      check (author_name is null or char_length(author_name) between 1 and 80),
  constraint ideas_department_len  check (author_department is null or char_length(author_department) between 1 and 80),
  constraint ideas_audio_duration  check (audio_duration_seconds is null or audio_duration_seconds between 1 and 120),
  constraint ideas_status_valid    check (status in ('nueva', 'leida', 'destacada')),
  -- Una idea sin contenido no es una idea.
  constraint ideas_has_content     check (description is not null or audio_path is not null),
  -- Si hay audio, hay duración. Y viceversa.
  constraint ideas_audio_coherent  check (
    (audio_path is null and audio_duration_seconds is null) or
    (audio_path is not null and audio_duration_seconds is not null)
  )
);

create index if not exists ideas_created_at_idx on public.ideas (created_at desc);
create index if not exists ideas_status_idx     on public.ideas (status);

alter table public.ideas enable row level security;
revoke all on public.ideas from anon, authenticated;


-- ── 2. Rate limiting (persistente: las funciones serverless no tienen memoria) ─
create table if not exists public.rate_limits (
  bucket        text primary key,
  count         integer not null default 0,
  window_start  timestamptz not null default now(),
  locked_until  timestamptz
);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- Consume una unidad del cubo y decide si la petición pasa. Atómico (FOR UPDATE).
-- Devuelve allowed=false y los segundos que faltan cuando hay bloqueo.
create or replace function public.hit_rate_limit(
  p_bucket          text,
  p_max             integer,
  p_window_seconds  integer,
  p_lock_seconds    integer
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r public.rate_limits%rowtype;
begin
  insert into public.rate_limits (bucket) values (p_bucket)
  on conflict (bucket) do nothing;

  select * into r from public.rate_limits where bucket = p_bucket for update;

  -- Bloqueado por intentos previos.
  if r.locked_until is not null and r.locked_until > now() then
    return query select false, ceil(extract(epoch from (r.locked_until - now())))::integer;
    return;
  end if;

  -- La ventana ha caducado: se reinicia el contador.
  if r.window_start < now() - make_interval(secs => p_window_seconds) then
    update public.rate_limits
       set count = 1, window_start = now(), locked_until = null
     where bucket = p_bucket;
    return query select true, 0;
    return;
  end if;

  -- Cupo agotado dentro de la ventana: se bloquea.
  if r.count + 1 > p_max then
    update public.rate_limits
       set locked_until = now() + make_interval(secs => p_lock_seconds),
           count = 0,
           window_start = now()
     where bucket = p_bucket;
    return query select false, p_lock_seconds;
    return;
  end if;

  update public.rate_limits set count = r.count + 1 where bucket = p_bucket;
  return query select true, 0;
end;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer, integer) from public, anon, authenticated;


-- ── 3. Registro de eventos de seguridad ─────────────────────────────────────
-- Sin registro no hay incidente; solo hay una sorpresa dentro de seis meses.
-- La IP se guarda HASHEADA: sirve para correlacionar, no identifica a nadie.
create table if not exists public.admin_audit (
  id       bigint generated always as identity primary key,
  at       timestamptz not null default now(),
  event    text not null,
  ip_hash  text,
  detail   jsonb
);

create index if not exists admin_audit_at_idx on public.admin_audit (at desc);

alter table public.admin_audit enable row level security;
revoke all on public.admin_audit from anon, authenticated;


-- ── 4. Keepalive (cron anti-inactividad de Supabase) ────────────────────────
-- El manual de lanzamiento propone una política `for all to anon using (true)`.
-- No la usamos: eso deja la tabla escribible por cualquier anónimo de internet.
-- El cron corre en el servidor con service_role, así que no necesita política.
create table if not exists public.keepalive (
  id         integer primary key default 1,
  last_ping  timestamptz not null default now()
);

insert into public.keepalive (id) values (1) on conflict (id) do nothing;

alter table public.keepalive enable row level security;
revoke all on public.keepalive from anon, authenticated;


-- ── 5. Storage: bucket privado para los audios ──────────────────────────────
-- Privado, con límite de tamaño y allowlist de MIME reales aplicados por el
-- propio Storage. Sin políticas en storage.objects: solo service_role escribe,
-- y los admins leen mediante URLs firmadas con caducidad.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'idea-audios',
  'idea-audios',
  false,
  2097152, -- 2 MB
  -- webm/ogg los graba el navegador; mp4(m4a) y mpeg(mp3) llegan del teléfono.
  array['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg']
)
on conflict (id) do update
  set public             = false,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;


-- ── 6. Verificación ─────────────────────────────────────────────────────────
-- Debe devolver rowsecurity = true en las cuatro tablas y 0 políticas.
--
--   select tablename, rowsecurity from pg_tables where schemaname = 'public';
--   select count(*) from pg_policies where schemaname = 'public';
--
-- Y en el panel: Advisors → Security Advisor debe quedar a cero avisos.
