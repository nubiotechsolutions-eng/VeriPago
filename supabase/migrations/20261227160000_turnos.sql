-- Cierre de caja: vendedores, turnos y movimientos de efectivo.
-- Nadie escribe estas tablas desde el navegador: solo por las funciones de abajo.

create table public.vendedores (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  sucursal_id uuid not null,
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (negocio_id, sucursal_id, id),
  foreign key (negocio_id, sucursal_id) references public.sucursales (negocio_id, id)
);
create unique index vendedores_nombre_idx on public.vendedores
  (sucursal_id, lower(regexp_replace(trim(nombre), '\s+', ' ', 'g'))) where activo;

create table public.turnos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  sucursal_id uuid not null,
  terminal_id uuid not null,
  vendedor_id uuid,
  -- Copia del nombre: el cierre no cambia si luego se edita al vendedor.
  vendedor text not null,
  fondo_centimos bigint not null check (fondo_centimos between 0 and 99999999),
  abierto_en timestamptz not null default now(),
  -- Lo que contó antes de ver lo esperado. Si después lo corrige, este se conserva.
  primer_conteo_centimos bigint,
  contado_centimos bigint check (contado_centimos between 0 and 99999999),
  esperado_centimos bigint,
  diferencia_centimos bigint generated always as (contado_centimos - esperado_centimos) stored,
  ventas_centimos bigint,
  digitales_centimos bigint,
  observacion text check (length(trim(observacion)) between 1 and 500),
  cerrado_en timestamptz,
  -- Solo si lo cerró el dueño desde el panel, sin contar el efectivo.
  cerrado_por uuid,
  unique (negocio_id, sucursal_id, id),
  foreign key (negocio_id, sucursal_id, terminal_id) references public.terminales (negocio_id, sucursal_id, id),
  foreign key (negocio_id, sucursal_id, vendedor_id) references public.vendedores (negocio_id, sucursal_id, id),
  check (cerrado_en is null or (
    esperado_centimos is not null and ventas_centimos is not null and digitales_centimos is not null
    and (contado_centimos is not null or cerrado_por is not null)
    and (contado_centimos is not distinct from esperado_centimos or observacion is not null)
  ))
);
create unique index turnos_uno_abierto_idx on public.turnos (terminal_id) where cerrado_en is null;
create index turnos_negocio_idx on public.turnos (negocio_id, abierto_en desc);
create index turnos_sucursal_idx on public.turnos (sucursal_id, abierto_en desc);

create table public.movimientos_efectivo (
  -- Lo crea la caja una vez por movimiento: reintentar no lo repite.
  id uuid primary key,
  negocio_id uuid not null,
  sucursal_id uuid not null,
  turno_id uuid not null,
  tipo text not null check (tipo in ('venta', 'ingreso', 'gasto', 'retiro')),
  monto_centimos bigint not null check (monto_centimos between 1 and 99999999),
  motivo text check (length(trim(motivo)) between 1 and 200),
  creado_en timestamptz not null default now(),
  -- No se borra ni se edita: se anula y sigue a la vista.
  anulado_en timestamptz,
  check (tipo = 'venta' or motivo is not null),
  foreign key (negocio_id, sucursal_id, turno_id) references public.turnos (negocio_id, sucursal_id, id)
);
create index movimientos_turno_idx on public.movimientos_efectivo (turno_id, creado_en);

-- Un pago atendido pertenece al turno que lo marcó.
alter table public.pagos add column turno_id uuid,
  add foreign key (negocio_id, sucursal_id, turno_id) references public.turnos (negocio_id, sucursal_id, id);
create index pagos_turno_idx on public.pagos (turno_id) where turno_id is not null;

alter table public.vendedores enable row level security;
alter table public.turnos enable row level security;
alter table public.movimientos_efectivo enable row level security;
revoke all on public.vendedores, public.turnos, public.movimientos_efectivo
  from public, anon, authenticated, service_role;

create policy dueno_lee on public.vendedores for select to authenticated
  using (negocio_id in (select interno.negocios_dueno()));
create policy miembros_leen on public.turnos for select to authenticated
  using (negocio_id in (select interno.negocios_dueno()) or sucursal_id in (select interno.sucursales_encargado()));
create policy miembros_leen on public.movimientos_efectivo for select to authenticated
  using (negocio_id in (select interno.negocios_dueno()) or sucursal_id in (select interno.sucursales_encargado()));
grant select on public.vendedores, public.turnos, public.movimientos_efectivo to authenticated;

-- Un turno cerrado no se modifica, ni siquiera por un error del servidor.
create function interno.proteger_turno() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.cerrado_en is not null then
    raise exception 'turno cerrado' using errcode = '55000';
  end if;
  return new;
end
$$;
create trigger proteger_turno before update on public.turnos
  for each row execute function interno.proteger_turno();

-- "for share" hace esperar al cierre: ningún pago entra a un turno ya cuadrado.
create or replace function interno.anotar_atencion() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select t.id into strict new.atendido_por
  from public.terminales t
  where t.auth_user_id = (select auth.uid()) and t.revocado_en is null
    and t.sucursal_id = new.sucursal_id;
  new.atendido_en := now();
  select u.id into new.turno_id from public.turnos u
  where u.terminal_id = new.atendido_por and u.cerrado_en is null
  for share;
  return new;
end
$$;

create function interno.sumas_turno(p_turno_id uuid, out esperado bigint, out ventas bigint, out digitales bigint, out pagos bigint)
language sql stable security definer set search_path = '' as $$
  select
    t.fondo_centimos + m.neto, m.ventas, p.total, p.cantidad
  from public.turnos t,
    lateral (select
      coalesce(sum(case when tipo in ('venta', 'ingreso') then monto_centimos else -monto_centimos end), 0)::bigint neto,
      coalesce(sum(monto_centimos) filter (where tipo = 'venta'), 0)::bigint ventas
      from public.movimientos_efectivo where turno_id = t.id and anulado_en is null) m,
    lateral (select coalesce(sum(monto_centimos), 0)::bigint total, count(*) cantidad
      from public.pagos where turno_id = t.id) p
  where t.id = p_turno_id
$$;

-- Acciones de la caja. La sesión decide de qué caja se trata: nunca un dato
-- que envíe el navegador.
create function interno.exigir_terminal() returns public.terminales
language plpgsql stable security definer set search_path = '' as $$
declare
  v public.terminales;
begin
  select * into v from public.terminales where auth_user_id = (select auth.uid()) and revocado_en is null;
  if not found then raise exception 'sin permiso' using errcode = '42501'; end if;
  return v;
end
$$;

create function interno.abrir_turno(p_vendedor_id uuid, p_fondo bigint) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_caja public.terminales := interno.exigir_terminal();
  v_vendedor text;
  v_id uuid;
begin
  if p_vendedor_id is null then
    -- Sin vendedores registrados, el turno lleva el nombre de la caja.
    if exists (select 1 from public.vendedores where sucursal_id = v_caja.sucursal_id and activo) then
      raise exception 'falta el vendedor' using errcode = '22023';
    end if;
    v_vendedor := v_caja.nombre;
  else
    select nombre into v_vendedor from public.vendedores
      where id = p_vendedor_id and sucursal_id = v_caja.sucursal_id and activo;
    if not found then raise exception 'vendedor inválido' using errcode = '22023'; end if;
  end if;
  insert into public.turnos (negocio_id, sucursal_id, terminal_id, vendedor_id, vendedor, fondo_centimos)
    values (v_caja.negocio_id, v_caja.sucursal_id, v_caja.id, p_vendedor_id, v_vendedor, p_fondo)
    returning id into v_id;
  return v_id;
end
$$;

create function interno.registrar_movimiento(p_id uuid, p_tipo text, p_monto bigint, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_caja public.terminales := interno.exigir_terminal();
  v_turno uuid;
begin
  select id into v_turno from public.turnos where terminal_id = v_caja.id and cerrado_en is null for share;
  if not found then raise exception 'no hay turno abierto' using errcode = '55000'; end if;
  insert into public.movimientos_efectivo (id, negocio_id, sucursal_id, turno_id, tipo, monto_centimos, motivo)
    values (p_id, v_caja.negocio_id, v_caja.sucursal_id, v_turno, p_tipo, p_monto, nullif(trim(p_motivo), ''))
    on conflict (id) do nothing;
end
$$;

create function interno.anular_movimiento(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_caja public.terminales := interno.exigir_terminal();
  v_turno uuid;
begin
  select id into v_turno from public.turnos where terminal_id = v_caja.id and cerrado_en is null for share;
  if not found then raise exception 'no hay turno abierto' using errcode = '55000'; end if;
  update public.movimientos_efectivo set anulado_en = now()
    where id = p_id and turno_id = v_turno and anulado_en is null;
end
$$;

-- Si no cuadra y falta la observación, no cierra: guarda el primer conteo y
-- devuelve la diferencia. Repetir el pedido de un turno ya cerrado no cambia nada.
create function interno.cerrar_turno(p_turno_id uuid, p_contado bigint, p_observacion text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_caja public.terminales := interno.exigir_terminal();
  v_turno public.turnos;
  v_sumas record;
  v_observacion text := nullif(trim(p_observacion), '');
begin
  if p_contado is null or p_contado not between 0 and 99999999 then
    raise exception 'conteo inválido' using errcode = '22023';
  end if;
  select * into v_turno from public.turnos where id = p_turno_id and terminal_id = v_caja.id for update;
  if not found then raise exception 'sin permiso' using errcode = '42501'; end if;

  if v_turno.cerrado_en is null then
    select * into v_sumas from interno.sumas_turno(p_turno_id);
    if p_contado <> v_sumas.esperado and v_observacion is null then
      update public.turnos set primer_conteo_centimos = coalesce(primer_conteo_centimos, p_contado) where id = p_turno_id;
      return jsonb_build_object('cerrado', false, 'esperadoCentimos', v_sumas.esperado,
        'contadoCentimos', p_contado, 'diferenciaCentimos', p_contado - v_sumas.esperado);
    end if;
    update public.turnos set
      primer_conteo_centimos = coalesce(primer_conteo_centimos, p_contado), contado_centimos = p_contado,
      esperado_centimos = v_sumas.esperado, ventas_centimos = v_sumas.ventas, digitales_centimos = v_sumas.digitales,
      observacion = v_observacion, cerrado_en = now()
      where id = p_turno_id returning * into v_turno;
  end if;
  return jsonb_build_object('cerrado', true, 'esperadoCentimos', v_turno.esperado_centimos,
    'contadoCentimos', v_turno.contado_centimos, 'diferenciaCentimos', v_turno.diferencia_centimos);
end
$$;

-- No incluye lo esperado: el vendedor cuenta primero.
create function interno.leer_turno() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'vendedores', (
      select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'nombre', v.nombre) order by v.nombre), '[]')
      from public.vendedores v where v.sucursal_id = c.sucursal_id and v.activo
    ),
    'turno', (
      select jsonb_build_object(
        'id', t.id, 'vendedor', t.vendedor, 'abiertoEn', t.abierto_en, 'fondoCentimos', t.fondo_centimos,
        'ventasCentimos', s.ventas, 'digitalesCentimos', s.digitales, 'digitales', s.pagos,
        'movimientos', (
          select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'tipo', m.tipo, 'montoCentimos', m.monto_centimos,
            'motivo', m.motivo, 'creadoEn', m.creado_en, 'anulado', m.anulado_en is not null) order by m.creado_en desc), '[]')
          from public.movimientos_efectivo m where m.turno_id = t.id
        ))
      from public.turnos t cross join lateral interno.sumas_turno(t.id) s
      where t.terminal_id = c.id and t.cerrado_en is null
    ),
    'ultimo', (
      select jsonb_build_object(
        'vendedor', t.vendedor, 'cerradoEn', t.cerrado_en, 'fondoCentimos', t.fondo_centimos,
        'ventasCentimos', t.ventas_centimos, 'digitalesCentimos', t.digitales_centimos,
        'esperadoCentimos', t.esperado_centimos, 'contadoCentimos', t.contado_centimos,
        'diferenciaCentimos', t.diferencia_centimos, 'observacion', t.observacion)
      from public.turnos t where t.terminal_id = c.id and t.cerrado_en is not null
      order by t.cerrado_en desc limit 1
    )
  )
  from public.terminales c
  where c.auth_user_id = (select auth.uid()) and c.revocado_en is null
$$;

-- Puertas públicas. "begin atomic" fija las funciones internas al crearlas, así
-- el navegador no necesita acceso al esquema interno.
create function public.leer_turno() returns jsonb language sql stable set search_path = ''
  begin atomic select interno.leer_turno(); end;
create function public.abrir_turno(p_vendedor_id uuid, p_fondo bigint) returns uuid language sql set search_path = ''
  begin atomic select interno.abrir_turno(p_vendedor_id, p_fondo); end;
create function public.registrar_movimiento(p_id uuid, p_tipo text, p_monto bigint, p_motivo text) returns void language sql set search_path = ''
  begin atomic select interno.registrar_movimiento(p_id, p_tipo, p_monto, p_motivo); end;
create function public.anular_movimiento(p_id uuid) returns void language sql set search_path = ''
  begin atomic select interno.anular_movimiento(p_id); end;
create function public.cerrar_turno(p_turno_id uuid, p_contado bigint, p_observacion text) returns jsonb language sql set search_path = ''
  begin atomic select interno.cerrar_turno(p_turno_id, p_contado, p_observacion); end;

revoke all on function
  interno.proteger_turno(), interno.sumas_turno(uuid), interno.exigir_terminal(),
  interno.leer_turno(), interno.abrir_turno(uuid, bigint), interno.registrar_movimiento(uuid, text, bigint, text),
  interno.anular_movimiento(uuid), interno.cerrar_turno(uuid, bigint, text),
  public.leer_turno(), public.abrir_turno(uuid, bigint), public.registrar_movimiento(uuid, text, bigint, text),
  public.anular_movimiento(uuid), public.cerrar_turno(uuid, bigint, text)
  from public, anon, authenticated, service_role;
grant execute on function
  interno.leer_turno(), interno.abrir_turno(uuid, bigint), interno.registrar_movimiento(uuid, text, bigint, text),
  interno.anular_movimiento(uuid), interno.cerrar_turno(uuid, bigint, text),
  public.leer_turno(), public.abrir_turno(uuid, bigint), public.registrar_movimiento(uuid, text, bigint, text),
  public.anular_movimiento(uuid), public.cerrar_turno(uuid, bigint, text)
  to authenticated;

-- Acciones del dueño, a través del servidor.
grant select, insert, update (activo) on public.vendedores to service_role;
grant select, update (esperado_centimos, ventas_centimos, digitales_centimos, observacion, cerrado_en, cerrado_por)
  on public.turnos to service_role;

create function public.crear_vendedor(p_actor uuid, p_sucursal_id uuid, p_nombre text) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_negocio uuid;
  v_id uuid;
begin
  select negocio_id into v_negocio from public.sucursales where id = p_sucursal_id;
  perform interno.exigir_administrador(p_actor, v_negocio);
  insert into public.vendedores (negocio_id, sucursal_id, nombre)
    values (v_negocio, p_sucursal_id, p_nombre) returning id into v_id;
  insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
    values (p_actor, 'crear_vendedor', v_negocio, v_id);
  return v_id;
end
$$;

create function public.quitar_vendedor(p_actor uuid, p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  v_negocio uuid;
begin
  select negocio_id into v_negocio from public.vendedores where id = p_id;
  perform interno.exigir_administrador(p_actor, v_negocio);
  update public.vendedores set activo = false where id = p_id and activo;
  if found then
    insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
      values (p_actor, 'quitar_vendedor', v_negocio, p_id);
  end if;
end
$$;

-- Para un turno que la caja ya no puede cerrar. Queda sin conteo y con motivo.
create function public.cerrar_turno_sin_conteo(p_actor uuid, p_id uuid, p_observacion text) returns void
language plpgsql set search_path = '' as $$
declare
  v_turno public.turnos;
begin
  select * into v_turno from public.turnos where id = p_id for update;
  perform interno.exigir_administrador(p_actor, v_turno.negocio_id);
  if v_turno.cerrado_en is not null then return; end if;
  update public.turnos set (esperado_centimos, ventas_centimos, digitales_centimos) =
      (select esperado, ventas, digitales from interno.sumas_turno(p_id)),
    observacion = p_observacion, cerrado_en = now(), cerrado_por = p_actor
    where id = p_id;
  insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
    values (p_actor, 'cerrar_turno_sin_conteo', v_turno.negocio_id, p_id);
end
$$;

revoke all on function public.crear_vendedor(uuid, uuid, text), public.quitar_vendedor(uuid, uuid),
  public.cerrar_turno_sin_conteo(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.crear_vendedor(uuid, uuid, text), public.quitar_vendedor(uuid, uuid),
  public.cerrar_turno_sin_conteo(uuid, uuid, text), interno.sumas_turno(uuid) to service_role;
