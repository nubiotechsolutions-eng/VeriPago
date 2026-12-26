-- Negocios, sucursales y personas.

create table public.negocios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) between 1 and 120),
  rubro text check (length(rubro) <= 80),
  estado text not null default 'prueba'
    check (estado in ('prueba', 'activo', 'vencido', 'suspendido')),
  zona_horaria text not null default 'America/Lima',
  creado_en timestamptz not null default now()
);

create table public.sucursales (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id),
  nombre text not null check (length(trim(nombre)) between 1 and 120),
  direccion text check (length(direccion) <= 200),
  activa boolean not null default true,
  creado_en timestamptz not null default now(),
  -- Permite claves foráneas compuestas que impiden mezclar negocios.
  unique (negocio_id, id)
);

create table public.miembros (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  rol text not null check (rol in ('dueno', 'encargado')),
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (negocio_id, usuario_id),
  unique (negocio_id, id)
);
create index miembros_usuario_idx on public.miembros (usuario_id) where activo;

create table public.miembro_sucursales (
  negocio_id uuid not null,
  miembro_id uuid not null,
  sucursal_id uuid not null,
  primary key (miembro_id, sucursal_id),
  foreign key (negocio_id, miembro_id)
    references public.miembros (negocio_id, id) on delete cascade,
  foreign key (negocio_id, sucursal_id)
    references public.sucursales (negocio_id, id)
);
create index miembro_sucursales_negocio_idx
  on public.miembro_sucursales (negocio_id, sucursal_id);

alter table public.negocios enable row level security;
alter table public.sucursales enable row level security;
alter table public.miembros enable row level security;
alter table public.miembro_sucursales enable row level security;

revoke all on public.negocios, public.sucursales, public.miembros, public.miembro_sucursales
  from public, anon, authenticated, service_role;
