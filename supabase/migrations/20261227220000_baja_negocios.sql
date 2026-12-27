-- El superadmin desactiva, reactiva y elimina negocios.
-- Desactivado: el dueño y las cajas pierden el acceso, pero los avisos del
-- celular se siguen guardando para no perder pagos si se reactiva.

alter table public.negocios
  add column estado_anterior text check (estado_anterior in ('prueba', 'activo', 'vencido')),
  add check ((estado = 'suspendido') = (estado_anterior is not null)) not valid;

-- De estas funciones dependen todas las reglas de lectura y de la caja.
create or replace function interno.negocios_dueno() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.negocio_id
  from public.miembros m
  join public.negocios n on n.id = m.negocio_id and n.estado <> 'suspendido'
  where m.usuario_id = (select auth.uid()) and m.activo and m.rol = 'dueno'
$$;

create or replace function interno.sucursales_encargado() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select ms.sucursal_id
  from public.miembro_sucursales ms
  join public.miembros m on m.id = ms.miembro_id
  join public.negocios n on n.id = m.negocio_id and n.estado <> 'suspendido'
  where m.usuario_id = (select auth.uid()) and m.activo and m.rol = 'encargado'
$$;

create or replace function interno.sucursales_terminal() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select t.sucursal_id
  from public.terminales t
  join public.negocios n on n.id = t.negocio_id and n.estado <> 'suspendido'
  where t.auth_user_id = (select auth.uid()) and t.revocado_en is null
$$;

create or replace function interno.negocio_terminal() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select t.negocio_id from public.terminales t
  join public.negocios n on n.id = t.negocio_id and n.estado <> 'suspendido'
  where t.auth_user_id = (select auth.uid()) and t.revocado_en is null
$$;

create or replace function interno.exigir_terminal() returns public.terminales
language plpgsql stable security definer set search_path = '' as $$
declare
  v public.terminales;
begin
  select t.* into v from public.terminales t
    join public.negocios n on n.id = t.negocio_id and n.estado <> 'suspendido'
    where t.auth_user_id = (select auth.uid()) and t.revocado_en is null;
  if not found then raise exception 'sin permiso' using errcode = '42501'; end if;
  return v;
end
$$;

create or replace function interno.exigir_administrador(p_actor uuid, p_negocio_id uuid) returns void
language plpgsql stable set search_path = '' as $$
begin
  if p_negocio_id is null or not (
    public.es_superadmin(p_actor)
    or exists (
      select 1 from public.miembros m
      join public.negocios n on n.id = m.negocio_id and n.estado <> 'suspendido'
      where m.usuario_id = p_actor and m.negocio_id = p_negocio_id and m.rol = 'dueno' and m.activo
    )
  ) then
    raise exception 'sin permiso' using errcode = '42501';
  end if;
end
$$;

create or replace function public.canjear_codigo_caja(p_hash bytea, p_auth_user_id uuid)
returns boolean
language plpgsql set search_path = '' as $$
declare
  v_codigo public.codigos_vinculacion;
begin
  update public.codigos_vinculacion c set usado_en = now()
  where codigo_hash = p_hash and tipo = 'terminal' and usado_en is null and vence_en > now()
    and exists (select 1 from public.negocios n where n.id = c.negocio_id and n.estado <> 'suspendido')
  returning * into v_codigo;
  if not found then return false; end if;

  insert into public.terminales (negocio_id, sucursal_id, auth_user_id, nombre)
  values (v_codigo.negocio_id, v_codigo.sucursal_id, p_auth_user_id, v_codigo.nombre);
  return true;
end
$$;

-- Permite explicar por qué no hay acceso. Solo nombra los negocios propios.
create function interno.negocios_desactivados() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(n.nombre order by n.nombre), '{}')
  from public.negocios n
  where n.estado = 'suspendido' and (
    exists (select 1 from public.miembros m
      where m.negocio_id = n.id and m.usuario_id = (select auth.uid()) and m.activo)
    or exists (select 1 from public.terminales t
      where t.negocio_id = n.id and t.auth_user_id = (select auth.uid()) and t.revocado_en is null)
  )
$$;
create function public.negocios_desactivados() returns text[] language sql stable set search_path = ''
  begin atomic select interno.negocios_desactivados(); end;

grant update (estado, estado_anterior) on public.negocios to service_role;

create function public.desactivar_negocio(p_actor uuid, p_id uuid, p_motivo text) returns void
language plpgsql set search_path = '' as $$
begin
  perform interno.exigir_superadmin(p_actor);
  if coalesce(length(trim(p_motivo)), 0) not between 1 and 500 then
    raise exception 'falta el motivo' using errcode = '22023';
  end if;
  update public.negocios set estado_anterior = estado, estado = 'suspendido'
    where id = p_id and estado <> 'suspendido';
  if found then
    insert into public.auditoria (actor_id, accion, negocio_id, entidad_id, detalle)
      values (p_actor, 'desactivar_negocio', p_id, p_id, jsonb_build_object('motivo', trim(p_motivo)));
  end if;
end
$$;

create function public.reactivar_negocio(p_actor uuid, p_id uuid, p_motivo text) returns void
language plpgsql set search_path = '' as $$
begin
  perform interno.exigir_superadmin(p_actor);
  if coalesce(length(trim(p_motivo)), 0) not between 1 and 500 then
    raise exception 'falta el motivo' using errcode = '22023';
  end if;
  update public.negocios set estado = coalesce(estado_anterior, 'activo'), estado_anterior = null
    where id = p_id and estado = 'suspendido';
  if found then
    insert into public.auditoria (actor_id, accion, negocio_id, entidad_id, detalle)
      values (p_actor, 'reactivar_negocio', p_id, p_id, jsonb_build_object('motivo', trim(p_motivo)));
  end if;
end
$$;

-- Borra el negocio, todos sus datos y las cuentas que solo servían para él.
-- Es todo o nada. "security definer": el servidor sigue sin poder borrar pagos
-- por otra vía. Devuelve cuántas cuentas eliminó.
create function interno.eliminar_negocio(p_actor uuid, p_id uuid, p_nombre text, p_motivo text) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio public.negocios;
  v_usuarios uuid[];
  v_cuentas integer;
begin
  perform interno.exigir_superadmin(p_actor);
  if coalesce(length(trim(p_motivo)), 0) not between 1 and 500 then
    raise exception 'falta el motivo' using errcode = '22023';
  end if;
  select * into v_negocio from public.negocios where id = p_id for update;
  if not found then raise exception 'no existe' using errcode = 'P0002'; end if;
  if v_negocio.estado <> 'suspendido' then
    raise exception 'primero desactívalo' using errcode = '55000';
  end if;
  if trim(p_nombre) is distinct from trim(v_negocio.nombre) then
    raise exception 'el nombre no coincide' using errcode = '22023';
  end if;

  -- Un aviso que llegue ahora espera aquí y luego no encuentra su celular.
  perform 1 from public.dispositivos where negocio_id = p_id for update;

  select coalesce(array_agg(distinct u), '{}') into v_usuarios from (
    select usuario_id u from public.miembros where negocio_id = p_id
    union all
    select auth_user_id from public.terminales where negocio_id = p_id and auth_user_id is not null
  ) x;

  delete from public.pagos where negocio_id = p_id;
  delete from public.movimientos_efectivo where negocio_id = p_id;
  delete from public.turnos where negocio_id = p_id;
  delete from public.vendedores where negocio_id = p_id;
  delete from public.avisos_no_reconocidos where negocio_id = p_id;
  delete from public.codigos_vinculacion where negocio_id = p_id;
  delete from public.dispositivos where negocio_id = p_id;
  delete from public.terminales where negocio_id = p_id;
  delete from public.miembro_sucursales where negocio_id = p_id;
  delete from public.miembros where negocio_id = p_id;
  delete from public.sucursales where negocio_id = p_id;
  delete from public.auditoria where negocio_id = p_id;
  delete from public.negocios where id = p_id;

  -- El bloqueo impide que una cuenta entre a otro negocio mientras se decide.
  perform 1 from auth.users where id = any (v_usuarios) for update;
  delete from auth.users u where u.id = any (v_usuarios)
    and not exists (select 1 from public.superadmins s where s.usuario_id = u.id)
    and not exists (select 1 from public.miembros m where m.usuario_id = u.id)
    and not exists (select 1 from public.terminales t where t.auth_user_id = u.id);
  get diagnostics v_cuentas = row_count;

  -- Única constancia que queda: quién, cuándo, qué negocio y por qué.
  insert into public.auditoria (actor_id, accion, entidad_id, detalle)
    values (p_actor, 'eliminar_negocio', p_id,
      jsonb_build_object('nombre', v_negocio.nombre, 'motivo', trim(p_motivo), 'cuentas', v_cuentas));
  return v_cuentas;
end
$$;
create function public.eliminar_negocio(p_actor uuid, p_id uuid, p_nombre text, p_motivo text) returns integer
language sql set search_path = '' as $$ select interno.eliminar_negocio(p_actor, p_id, p_nombre, p_motivo) $$;

revoke all on function
  interno.negocios_desactivados(), public.negocios_desactivados(),
  interno.eliminar_negocio(uuid, uuid, text, text), public.eliminar_negocio(uuid, uuid, text, text),
  public.desactivar_negocio(uuid, uuid, text), public.reactivar_negocio(uuid, uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function interno.negocios_desactivados(), public.negocios_desactivados() to authenticated;
grant execute on function
  interno.eliminar_negocio(uuid, uuid, text, text), public.eliminar_negocio(uuid, uuid, text, text),
  public.desactivar_negocio(uuid, uuid, text), public.reactivar_negocio(uuid, uuid, text)
  to service_role;
