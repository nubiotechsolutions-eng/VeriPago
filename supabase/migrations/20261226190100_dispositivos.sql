-- Celulares que leen avisos y pantallas de caja.

create table public.dispositivos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  sucursal_id uuid not null,
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  -- SHA-256 de una credencial aleatoria de 32 bytes. La credencial no se guarda.
  credencial_hash bytea not null unique check (octet_length(credencial_hash) = 32),
  ultima_senal_en timestamptz,
  version_app text check (length(version_app) <= 30),
  bateria smallint check (bateria between 0 and 100),
  permiso_notificaciones boolean,
  revocado_en timestamptz,
  creado_en timestamptz not null default now(),
  unique (negocio_id, sucursal_id, id),
  foreign key (negocio_id, sucursal_id) references public.sucursales (negocio_id, id)
);
-- Un Yape por sucursal: solo un lector vigente en cada una.
create unique index dispositivos_un_lector_idx
  on public.dispositivos (sucursal_id) where revocado_en is null;

create table public.terminales (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  sucursal_id uuid not null,
  auth_user_id uuid references auth.users (id) on delete set null,
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  ultimo_uso_en timestamptz,
  revocado_en timestamptz,
  creado_en timestamptz not null default now(),
  foreign key (negocio_id, sucursal_id) references public.sucursales (negocio_id, id)
);
-- Una sesión abre una sola caja vigente.
create unique index terminales_sesion_idx
  on public.terminales (auth_user_id) where revocado_en is null;
create index terminales_sucursal_idx on public.terminales (negocio_id, sucursal_id);

alter table public.dispositivos enable row level security;
alter table public.terminales enable row level security;

revoke all on public.dispositivos, public.terminales
  from public, anon, authenticated, service_role;
