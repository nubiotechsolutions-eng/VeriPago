-- Avisos de pago recibidos y avisos que no se pudieron leer.

create table public.pagos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  sucursal_id uuid not null,
  dispositivo_id uuid not null,
  evento_id uuid not null,
  origen text not null check (origen in ('yape')),
  pagador text not null check (length(pagador) between 1 and 120),
  monto_centimos bigint not null check (monto_centimos > 0),
  -- Es texto: puede empezar con cero.
  codigo text check (codigo ~ '^[0-9]{1,10}$'),
  -- Nulo cuando el lector no informa la hora (MacroDroid).
  notificado_en timestamptz,
  recibido_en timestamptz not null default now(),
  unique (dispositivo_id, evento_id),
  foreign key (negocio_id, sucursal_id, dispositivo_id)
    references public.dispositivos (negocio_id, sucursal_id, id)
);
create index pagos_sucursal_idx on public.pagos (sucursal_id, recibido_en desc);
create index pagos_negocio_idx on public.pagos (negocio_id, recibido_en desc);

create table public.avisos_no_reconocidos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  sucursal_id uuid not null,
  dispositivo_id uuid not null,
  evento_id uuid not null,
  origen text not null check (origen in ('yape')),
  titulo text not null check (length(titulo) <= 200),
  texto text not null check (length(texto) <= 1000),
  notificado_en timestamptz,
  recibido_en timestamptz not null default now(),
  revisado_en timestamptz,
  vence_en timestamptz not null default now() + interval '30 days',
  unique (dispositivo_id, evento_id),
  foreign key (negocio_id, sucursal_id, dispositivo_id)
    references public.dispositivos (negocio_id, sucursal_id, id)
);
create index avisos_no_reconocidos_negocio_idx
  on public.avisos_no_reconocidos (negocio_id, recibido_en desc);

alter table public.pagos enable row level security;
alter table public.avisos_no_reconocidos enable row level security;

revoke all on public.pagos, public.avisos_no_reconocidos
  from public, anon, authenticated, service_role;
