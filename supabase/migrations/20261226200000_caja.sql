-- Caja del vendedor: vinculación de un solo uso, lectura y "atendido".

create table public.codigos_vinculacion (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  sucursal_id uuid not null,
  tipo text not null check (tipo in ('terminal')),
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  -- SHA-256 del código. El código solo se muestra al crearlo.
  codigo_hash bytea not null unique check (octet_length(codigo_hash) = 32),
  vence_en timestamptz not null default now() + interval '10 minutes',
  usado_en timestamptz,
  creado_en timestamptz not null default now(),
  foreign key (negocio_id, sucursal_id) references public.sucursales (negocio_id, id)
);
create index codigos_vinculacion_sucursal_idx
  on public.codigos_vinculacion (negocio_id, sucursal_id);
alter table public.codigos_vinculacion enable row level security;
revoke all on public.codigos_vinculacion from public, anon, authenticated, service_role;

grant select, update (usado_en) on public.codigos_vinculacion to service_role;
grant insert on public.codigos_vinculacion, public.terminales to service_role;

-- Gasta el código y vincula la sesión en una sola operación: si dos pantallas
-- usan el mismo código a la vez, solo una queda vinculada.
create function public.canjear_codigo_caja(p_hash bytea, p_auth_user_id uuid)
returns boolean
language plpgsql set search_path = '' as $$
declare
  v_codigo public.codigos_vinculacion;
begin
  update public.codigos_vinculacion set usado_en = now()
  where codigo_hash = p_hash and tipo = 'terminal' and usado_en is null and vence_en > now()
  returning * into v_codigo;
  if not found then return false; end if;

  insert into public.terminales (negocio_id, sucursal_id, auth_user_id, nombre)
  values (v_codigo.negocio_id, v_codigo.sucursal_id, p_auth_user_id, v_codigo.nombre);
  return true;
end
$$;
revoke all on function public.canjear_codigo_caja(bytea, uuid) from public, anon, authenticated;
grant execute on function public.canjear_codigo_caja(bytea, uuid) to service_role;

-- Estado de cada pago.
alter table public.terminales add unique (negocio_id, sucursal_id, id);
alter table public.pagos
  add column estado text not null default 'recibido' check (estado in ('recibido', 'atendido')),
  add column atendido_en timestamptz,
  add column atendido_por uuid,
  add foreign key (negocio_id, sucursal_id, atendido_por)
    references public.terminales (negocio_id, sucursal_id, id),
  add check ((estado = 'atendido') = (atendido_en is not null and atendido_por is not null));

-- Una caja solo puede pasar un pago de hoy, de su sucursal, de recibido a
-- atendido. Si dos lo intentan, la segunda ya no encuentra la fila.
grant update (estado) on public.pagos to authenticated;
create policy caja_atiende on public.pagos for update to authenticated
  using (
    estado = 'recibido'
    and sucursal_id in (select interno.sucursales_terminal())
    and recibido_en >= (select interno.inicio_hoy())
  )
  with check (estado = 'atendido' and sucursal_id in (select interno.sucursales_terminal()));

-- Quién y cuándo los pone la base, no el navegador.
create function interno.anotar_atencion() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select t.id into strict new.atendido_por
  from public.terminales t
  where t.auth_user_id = (select auth.uid()) and t.revocado_en is null
    and t.sucursal_id = new.sucursal_id;
  new.atendido_en := now();
  return new;
end
$$;
create trigger anotar_atencion before update of estado on public.pagos
  for each row execute function interno.anotar_atencion();
create trigger avisar_atencion after update of estado on public.pagos
  for each row execute function interno.avisar_sucursal();

-- La caja debe saber que llegó un aviso ilegible, sin ver su texto.
alter table public.dispositivos add column ultimo_no_reconocido_en timestamptz;
grant select (ultimo_no_reconocido_en) on public.dispositivos to authenticated;
create function interno.anotar_no_reconocido() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.dispositivos set ultimo_no_reconocido_en = new.recibido_en
  where id = new.dispositivo_id;
  return null;
end
$$;
create trigger anotar_no_reconocido after insert on public.avisos_no_reconocidos
  for each row execute function interno.anotar_no_reconocido();
revoke all on function interno.anotar_atencion(), interno.anotar_no_reconocido()
  from public, anon, authenticated, service_role;

-- La caja lee lo mínimo de su propia sucursal.
create policy caja_lee on public.sucursales for select to authenticated
  using (id in (select interno.sucursales_terminal()));
create policy caja_lee on public.dispositivos for select to authenticated
  using (revocado_en is null and sucursal_id in (select interno.sucursales_terminal()));
create policy caja_lee on public.terminales for select to authenticated
  using (sucursal_id in (select interno.sucursales_terminal()));
create function interno.negocio_terminal() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select t.negocio_id from public.terminales t
  where t.auth_user_id = (select auth.uid()) and t.revocado_en is null
$$;
revoke all on function interno.negocio_terminal() from public, anon, service_role;
grant execute on function interno.negocio_terminal() to authenticated;
create policy caja_lee on public.negocios for select to authenticated
  using (id in (select interno.negocio_terminal()));

-- Todo lo que muestra la pantalla en una consulta. Se ejecuta con los permisos
-- de quien llama: RLS decide qué filas aparecen. Nulo si no es una caja vigente.
create function public.leer_caja() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'ahora', now(),
    'sucursalId', t.sucursal_id,
    'negocio', n.nombre,
    'sucursal', s.nombre,
    'lector', (
      select jsonb_build_object('ultimaSenalEn', d.ultima_senal_en, 'noReconocidoEn', d.ultimo_no_reconocido_en)
      from public.dispositivos d
      where d.sucursal_id = t.sucursal_id and d.revocado_en is null
    ),
    'pagos', coalesce((
      select jsonb_agg(p order by p."recibidoEn" desc) from (
        select g.id, g.pagador, g.monto_centimos as "montoCentimos", g.codigo, g.estado,
          g.notificado_en as "notificadoEn", g.recibido_en as "recibidoEn",
          a.nombre as "atendidoPor"
        from public.pagos g
        left join public.terminales a on a.id = g.atendido_por
        where g.sucursal_id = t.sucursal_id
          and g.recibido_en >= (now() - interval '24 hours')
        order by g.recibido_en desc limit 500
      ) p
    ), '[]'::jsonb)
  )
  from public.terminales t
  join public.sucursales s on s.id = t.sucursal_id
  join public.negocios n on n.id = t.negocio_id
  where t.auth_user_id = (select auth.uid()) and t.revocado_en is null
$$;
revoke all on function public.leer_caja() from public, anon, service_role;
grant execute on function public.leer_caja() to authenticated;
