-- El administrador también puede marcar un pago como atendido, desde su panel.
-- No es de ninguna caja: no entra en el cierre de ningún turno.

alter table public.pagos add column atendido_por_dueno boolean not null default false;

-- La regla anterior exigía siempre una caja. Se busca por su contenido: no tiene nombre propio.
do $$
declare
  v_regla name;
begin
  select conname into strict v_regla from pg_constraint
    where conrelid = 'public.pagos'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%atendido_en%';
  execute format('alter table public.pagos drop constraint %I', v_regla);
end
$$;
alter table public.pagos add constraint pagos_atencion_check check (
  (estado = 'atendido') = (atendido_en is not null and (atendido_por is not null or atendido_por_dueno))
  and not (atendido_por is not null and atendido_por_dueno)
);

-- El navegador solo puede escribir "estado": la marca del dueño la pone confirmar_pago.
create or replace function interno.anotar_atencion() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.atendido_en := now();
  if new.atendido_por_dueno then return new; end if;
  select t.id into strict new.atendido_por
  from public.terminales t
  where t.auth_user_id = (select auth.uid()) and t.revocado_en is null
    and t.sucursal_id = new.sucursal_id;
  select u.id into new.turno_id from public.turnos u
  where u.terminal_id = new.atendido_por and u.cerrado_en is null
  for share;
  return new;
end
$$;

grant update (estado, atendido_por_dueno) on public.pagos to service_role;

-- Falso si ya estaba atendido: gana quien lo marcó primero.
create function public.confirmar_pago(p_actor uuid, p_id uuid) returns boolean
language plpgsql set search_path = '' as $$
declare
  v_negocio uuid;
begin
  select negocio_id into v_negocio from public.pagos where id = p_id;
  perform interno.exigir_administrador(p_actor, v_negocio);
  update public.pagos set estado = 'atendido', atendido_por_dueno = true
    where id = p_id and estado = 'recibido';
  if not found then return false; end if;
  insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
    values (p_actor, 'confirmar_pago', v_negocio, p_id);
  return true;
end
$$;
revoke all on function public.confirmar_pago(uuid, uuid) from public, anon, authenticated;
grant execute on function public.confirmar_pago(uuid, uuid) to service_role;

-- Quita un código de vendedor que nadie usó: deja de servir y desaparece de la lista.
create function public.anular_codigo(p_actor uuid, p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  v_negocio uuid;
begin
  select negocio_id into v_negocio from public.codigos_vinculacion where id = p_id;
  perform interno.exigir_administrador(p_actor, v_negocio);
  update public.codigos_vinculacion set usado_en = now() where id = p_id and usado_en is null;
  if found then
    insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
      values (p_actor, 'anular_codigo', v_negocio, p_id);
  end if;
end
$$;
revoke all on function public.anular_codigo(uuid, uuid) from public, anon, authenticated;
grant execute on function public.anular_codigo(uuid, uuid) to service_role;

-- Las mismas consultas de antes; solo cambia quién aparece como "atendido por".
create or replace function public.leer_caja() returns jsonb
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
          case when g.atendido_por_dueno then 'Administrador' else a.nombre end as "atendidoPor"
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

create or replace function public.buscar_pagos(
  p_desde timestamptz, p_hasta timestamptz, p_sucursal_id uuid default null, p_estado text default null,
  p_busqueda text default null, p_limite int default 50, p_salto int default 0
) returns jsonb
language sql stable set search_path = '' as $$
  with filtrados as materialized (
    select g.id, g.sucursal_id, g.pagador, g.monto_centimos, g.codigo, g.estado, g.recibido_en, g.atendido_por, g.atendido_por_dueno
    from public.pagos g
    where g.recibido_en >= p_desde and g.recibido_en < p_hasta
      and (p_sucursal_id is null or g.sucursal_id = p_sucursal_id)
      and (p_estado is null or g.estado = p_estado)
      and (nullif(trim(p_busqueda), '') is null
        or strpos(coalesce(g.codigo, ''), trim(p_busqueda)) > 0
        or strpos(translate(lower(g.pagador), 'áéíóúü', 'aeiouu'), translate(lower(trim(p_busqueda)), 'áéíóúü', 'aeiouu')) > 0)
  )
  select jsonb_build_object(
    'cantidad', (select count(*) from filtrados),
    'totalCentimos', (select coalesce(sum(monto_centimos), 0) from filtrados),
    'sinAtender', (select count(*) from filtrados where estado = 'recibido'),
    'porDia', coalesce((
      select jsonb_agg(d order by d.dia desc) from (
        select (recibido_en at time zone 'America/Lima')::date as dia, count(*) as cantidad,
          sum(monto_centimos) as "totalCentimos"
        from filtrados group by 1
      ) d
    ), '[]'),
    'pagos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'sucursal', s.nombre, 'pagador', f.pagador, 'montoCentimos', f.monto_centimos, 'codigo', f.codigo,
        'recibidoEn', f.recibido_en, 'atendido', f.estado = 'atendido', 'atendidoPor', case when f.atendido_por_dueno then 'Administrador' else t.nombre end
      ) order by f.recibido_en desc, f.id)
      from (
        select * from filtrados order by recibido_en desc, id
        limit least(greatest(p_limite, 0), 10000) offset greatest(p_salto, 0)
      ) f
      join public.sucursales s on s.id = f.sucursal_id
      left join public.terminales t on t.id = f.atendido_por
    ), '[]')
  )
$$;
