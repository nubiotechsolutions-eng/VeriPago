-- El código es del vendedor y no se gasta: el administrador lo ve siempre, y deja
-- de servir solo si lo cambia o quita al vendedor. Usarlo en otro equipo reemplaza al anterior.

alter table public.codigos_vinculacion add column terminal_id uuid;
alter table public.codigos_vinculacion
  add foreign key (negocio_id, sucursal_id, terminal_id) references public.terminales (negocio_id, sucursal_id, id);
create index codigos_vinculacion_terminal_idx on public.codigos_vinculacion (terminal_id);
grant update (vence_en, terminal_id) on public.codigos_vinculacion to service_role;

-- Los ya usados recuperan su vendedor: ambos se escribieron en la misma operación, con la misma hora.
update public.codigos_vinculacion c set terminal_id = t.id
  from public.terminales t
  where c.usado_en = t.creado_en and c.sucursal_id = t.sucursal_id and c.nombre = t.nombre and t.revocado_en is null;
update public.codigos_vinculacion set vence_en = 'infinity' where terminal_id is not null;
-- Los demás usados se quitaron: antes bastaba "usado_en" para que no sirvieran.
update public.codigos_vinculacion set vence_en = now() where terminal_id is null and usado_en is not null and vence_en > now();

create or replace function interno.exigir_nombre_unico() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_nombre text := interno.nombre_comparable(new.nombre);
  v_repetido boolean;
begin
  if tg_op = 'UPDATE' and v_nombre = interno.nombre_comparable(old.nombre) then
    return new;
  end if;
  -- Dos altas simultáneas con el mismo nombre esperan turno.
  perform pg_advisory_xact_lock(hashtextextended(
    tg_table_name || ':' || v_nombre || ':' ||
    case tg_table_name when 'negocios' then '' else to_jsonb(new) ->> 'negocio_id' end, 0));

  if tg_table_name = 'negocios' then
    select exists (select 1 from public.negocios
      where id <> new.id and interno.nombre_comparable(nombre) = v_nombre) into v_repetido;
  elsif tg_table_name = 'sucursales' then
    select exists (select 1 from public.sucursales
      where id <> new.id and negocio_id = new.negocio_id
        and interno.nombre_comparable(nombre) = v_nombre) into v_repetido;
  else
    -- Un código nuevo para el mismo vendedor no repite su nombre.
    select exists (select 1 from public.terminales
      where sucursal_id = new.sucursal_id and revocado_en is null and id is distinct from new.terminal_id
        and interno.nombre_comparable(nombre) = v_nombre) into v_repetido;
    -- Pedir otro código para el mismo vendedor anula el anterior.
    update public.codigos_vinculacion set vence_en = now()
      where sucursal_id = new.sucursal_id and usado_en is null and vence_en > now()
        and interno.nombre_comparable(nombre) = v_nombre;
  end if;

  if v_repetido then
    raise exception 'nombre repetido' using errcode = '23505';
  end if;
  return new;
end
$$;

-- El vendedor conserva su historial; la cuenta técnica del equipo anterior se borra.
create function interno.reemplazar_equipo(p_terminal_id uuid, p_auth_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_anterior uuid;
begin
  select auth_user_id into v_anterior from public.terminales where id = p_terminal_id for update;
  update public.terminales set auth_user_id = p_auth_user_id where id = p_terminal_id;
  delete from auth.users u where u.id = v_anterior and u.id <> p_auth_user_id and u.email like '%@cajas.invalid'
    and not exists (select 1 from public.terminales t where t.auth_user_id = u.id);
end
$$;
revoke all on function interno.reemplazar_equipo(uuid, uuid) from public, anon, authenticated;
grant execute on function interno.reemplazar_equipo(uuid, uuid) to service_role;

create or replace function public.canjear_codigo_caja(p_hash bytea, p_auth_user_id uuid)
returns boolean
language plpgsql set search_path = '' as $$
declare
  v_codigo public.codigos_vinculacion;
  v_terminal uuid;
begin
  -- Bloquea la fila: dos equipos con el mismo código pasan uno después del otro.
  update public.codigos_vinculacion c set usado_en = coalesce(usado_en, now())
  where codigo_hash = p_hash and tipo = 'terminal' and vence_en > now()
    and exists (select 1 from public.negocios n where n.id = c.negocio_id and n.estado <> 'suspendido')
  returning * into v_codigo;
  if not found then return false; end if;

  if v_codigo.terminal_id is not null then
    perform interno.reemplazar_equipo(v_codigo.terminal_id, p_auth_user_id);
    return true;
  end if;
  insert into public.terminales (negocio_id, sucursal_id, auth_user_id, nombre)
  values (v_codigo.negocio_id, v_codigo.sucursal_id, p_auth_user_id, v_codigo.nombre)
  returning id into v_terminal;
  update public.codigos_vinculacion set terminal_id = v_terminal where id = v_codigo.id;
  return true;
end
$$;

-- El equipo ya vinculado sigue: solo deja de servir el código anterior.
create function public.cambiar_codigo(p_actor uuid, p_terminal_id uuid, p_nuevo_id uuid, p_hash bytea) returns void
language plpgsql set search_path = '' as $$
declare
  v_caja public.terminales;
begin
  select * into v_caja from public.terminales where id = p_terminal_id and revocado_en is null;
  perform interno.exigir_administrador(p_actor, v_caja.negocio_id);
  update public.codigos_vinculacion set vence_en = now() where terminal_id = v_caja.id and vence_en > now();
  insert into public.codigos_vinculacion (id, negocio_id, sucursal_id, tipo, nombre, codigo_hash, vence_en, usado_en, terminal_id)
    values (p_nuevo_id, v_caja.negocio_id, v_caja.sucursal_id, 'terminal', v_caja.nombre, p_hash, 'infinity', now(), v_caja.id);
  insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
    values (p_actor, 'cambiar_codigo', v_caja.negocio_id, v_caja.id);
end
$$;
revoke all on function public.cambiar_codigo(uuid, uuid, uuid, bytea) from public, anon, authenticated;
grant execute on function public.cambiar_codigo(uuid, uuid, uuid, bytea) to service_role;

create or replace function public.anular_codigo(p_actor uuid, p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  v_negocio uuid;
begin
  select negocio_id into v_negocio from public.codigos_vinculacion where id = p_id;
  perform interno.exigir_administrador(p_actor, v_negocio);
  -- El de un vendedor vinculado se quita con él, o se cambia.
  update public.codigos_vinculacion set vence_en = now() where id = p_id and terminal_id is null and vence_en > now();
  if found then
    insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
      values (p_actor, 'anular_codigo', v_negocio, p_id);
  end if;
end
$$;

create or replace function public.revocar_caja(p_actor uuid, p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  v_negocio uuid;
begin
  select negocio_id into v_negocio from public.terminales where id = p_id;
  perform interno.exigir_administrador(p_actor, v_negocio);
  -- Primero el código: mismo orden que al vincular, y así no puede volver a entrar.
  update public.codigos_vinculacion set vence_en = now() where terminal_id = p_id and vence_en > now();
  update public.terminales set revocado_en = now() where id = p_id and revocado_en is null;
  if found then
    insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
      values (p_actor, 'revocar_caja', v_negocio, p_id);
  end if;
end
$$;

-- El superadmin ve también los códigos de quienes ya están vinculados.
create or replace function public.accesos_negocio(p_actor uuid, p_id uuid) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform interno.exigir_superadmin(p_actor);
  if not exists (select 1 from public.negocios where id = p_id) then
    raise exception 'no existe' using errcode = 'P0002';
  end if;
  insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
    values (p_actor, 'ver_accesos', p_id, p_id);
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id, 'nombre', s.nombre,
      'conCelular', exists (select 1 from public.dispositivos d where d.sucursal_id = s.id and d.revocado_en is null),
      'cajas', (
        select coalesce(jsonb_agg(t.nombre order by t.nombre), '[]')
        from public.terminales t where t.sucursal_id = s.id and t.revocado_en is null
      ),
      'codigos', (
        select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'nombre', c.nombre, 'hash', encode(c.codigo_hash, 'hex'),
          'vinculado', c.terminal_id is not null) order by c.nombre), '[]')
        from public.codigos_vinculacion c where c.sucursal_id = s.id and c.vence_en > now()
      )
    ) order by s.nombre), '[]')
    from public.sucursales s where s.negocio_id = p_id
  );
end
$$;
