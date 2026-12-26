-- Alta y administración desde los paneles. Todo pasa por funciones que solo usa
-- el servidor y que comprueban en la base si quien actúa tiene permiso.

create table public.superadmins (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create table public.auditoria (
  id bigint generated always as identity primary key,
  -- Sin clave foránea: el registro permanece aunque se elimine la cuenta.
  actor_id uuid not null,
  accion text not null check (length(accion) <= 60),
  negocio_id uuid references public.negocios (id),
  entidad_id uuid,
  detalle jsonb not null default '{}',
  creado_en timestamptz not null default now()
);
create index auditoria_negocio_idx on public.auditoria (negocio_id, creado_en desc);

alter table public.superadmins enable row level security;
alter table public.auditoria enable row level security;
revoke all on public.superadmins, public.auditoria from public, anon, authenticated, service_role;
create policy dueno_lee on public.auditoria for select to authenticated
  using (negocio_id in (select interno.negocios_dueno()));
grant select on public.auditoria to authenticated;

grant select on public.superadmins, public.negocios, public.sucursales,
  public.miembros, public.terminales to service_role;
grant insert on public.negocios, public.sucursales, public.miembros,
  public.dispositivos, public.auditoria to service_role;
grant update (revocado_en) on public.dispositivos, public.terminales to service_role;

create function public.es_superadmin(p_usuario_id uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.superadmins where usuario_id = p_usuario_id and activo)
$$;

create function interno.exigir_administrador(p_actor uuid, p_negocio_id uuid) returns void
language plpgsql stable set search_path = '' as $$
begin
  if p_negocio_id is null or not (
    public.es_superadmin(p_actor)
    or exists (
      select 1 from public.miembros
      where usuario_id = p_actor and negocio_id = p_negocio_id and rol = 'dueno' and activo
    )
  ) then
    raise exception 'sin permiso' using errcode = '42501';
  end if;
end
$$;

create function interno.exigir_superadmin(p_actor uuid) returns void
language plpgsql stable set search_path = '' as $$
begin
  if not public.es_superadmin(p_actor) then
    raise exception 'sin permiso' using errcode = '42501';
  end if;
end
$$;

create function public.crear_negocio(
  p_actor uuid, p_dueno_id uuid, p_nombre text, p_rubro text, p_sucursal text
) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_negocio uuid;
begin
  perform interno.exigir_superadmin(p_actor);
  insert into public.negocios (nombre, rubro) values (p_nombre, p_rubro) returning id into v_negocio;
  insert into public.sucursales (negocio_id, nombre) values (v_negocio, p_sucursal);
  insert into public.miembros (negocio_id, usuario_id, rol) values (v_negocio, p_dueno_id, 'dueno');
  insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
    values (p_actor, 'crear_negocio', v_negocio, p_dueno_id);
  return v_negocio;
end
$$;

create function public.crear_sucursal(p_actor uuid, p_negocio_id uuid, p_nombre text, p_direccion text)
returns uuid
language plpgsql set search_path = '' as $$
declare
  v_id uuid;
begin
  perform interno.exigir_administrador(p_actor, p_negocio_id);
  insert into public.sucursales (negocio_id, nombre, direccion)
    values (p_negocio_id, p_nombre, p_direccion) returning id into v_id;
  insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
    values (p_actor, 'crear_sucursal', p_negocio_id, v_id);
  return v_id;
end
$$;

-- Reemplaza al lector anterior: hay un Yape por sucursal.
create function public.vincular_lector(p_actor uuid, p_sucursal_id uuid, p_nombre text, p_hash bytea)
returns uuid
language plpgsql set search_path = '' as $$
declare
  v_negocio uuid;
  v_id uuid;
begin
  select negocio_id into v_negocio from public.sucursales where id = p_sucursal_id;
  perform interno.exigir_administrador(p_actor, v_negocio);
  update public.dispositivos set revocado_en = now()
    where sucursal_id = p_sucursal_id and revocado_en is null;
  insert into public.dispositivos (negocio_id, sucursal_id, nombre, credencial_hash)
    values (v_negocio, p_sucursal_id, p_nombre, p_hash) returning id into v_id;
  insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
    values (p_actor, 'vincular_lector', v_negocio, v_id);
  return v_id;
end
$$;

create function public.revocar_lector(p_actor uuid, p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  v_negocio uuid;
begin
  select negocio_id into v_negocio from public.dispositivos where id = p_id;
  perform interno.exigir_administrador(p_actor, v_negocio);
  update public.dispositivos set revocado_en = now() where id = p_id and revocado_en is null;
  if found then
    insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
      values (p_actor, 'revocar_lector', v_negocio, p_id);
  end if;
end
$$;

create function public.revocar_caja(p_actor uuid, p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  v_negocio uuid;
begin
  select negocio_id into v_negocio from public.terminales where id = p_id;
  perform interno.exigir_administrador(p_actor, v_negocio);
  update public.terminales set revocado_en = now() where id = p_id and revocado_en is null;
  if found then
    insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
      values (p_actor, 'revocar_caja', v_negocio, p_id);
  end if;
end
$$;

-- Los correos están en "auth", que el servidor no puede leer por la API.
create function interno.usuario_por_correo(p_correo text) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from auth.users where email = lower(trim(p_correo)) and not is_sso_user
$$;
create function public.usuario_por_correo(p_correo text) returns uuid
language sql stable set search_path = '' as $$ select interno.usuario_por_correo(p_correo) $$;

-- Sin pagos ni nombres de pagadores: el superadmin no los ve.
create function interno.listar_negocios() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', n.id, 'nombre', n.nombre, 'rubro', n.rubro, 'estado', n.estado, 'creadoEn', n.creado_en,
    'duenos', (
      select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'correo', u.email) order by u.email), '[]')
      from public.miembros m join auth.users u on u.id = m.usuario_id
      where m.negocio_id = n.id and m.rol = 'dueno' and m.activo
    ),
    'sucursales', (select count(*) from public.sucursales s where s.negocio_id = n.id),
    'cajas', (select count(*) from public.terminales t where t.negocio_id = n.id and t.revocado_en is null),
    'lectores', (select count(*) from public.dispositivos d where d.negocio_id = n.id and d.revocado_en is null),
    'ultimaSenalEn', (select max(d.ultima_senal_en) from public.dispositivos d where d.negocio_id = n.id and d.revocado_en is null)
  ) order by n.creado_en desc), '[]')
  from public.negocios n
$$;
create function public.listar_negocios(p_actor uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform interno.exigir_superadmin(p_actor);
  return interno.listar_negocios();
end
$$;

-- Autoriza y anota antes de que el servidor cambie la contraseña. Nunca la de
-- otro superadmin: sería una forma de tomar su cuenta.
create function public.autorizar_nueva_clave(p_actor uuid, p_negocio_id uuid, p_dueno_id uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform interno.exigir_superadmin(p_actor);
  if exists (select 1 from public.superadmins where usuario_id = p_dueno_id) or not exists (
    select 1 from public.miembros
    where usuario_id = p_dueno_id and negocio_id = p_negocio_id and rol = 'dueno' and activo
  ) then
    raise exception 'sin permiso' using errcode = '42501';
  end if;
  insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
    values (p_actor, 'nueva_clave_temporal', p_negocio_id, p_dueno_id);
end
$$;

revoke all on function
  interno.exigir_administrador(uuid, uuid), interno.exigir_superadmin(uuid),
  interno.usuario_por_correo(text), interno.listar_negocios(),
  public.es_superadmin(uuid), public.crear_negocio(uuid, uuid, text, text, text),
  public.crear_sucursal(uuid, uuid, text, text), public.vincular_lector(uuid, uuid, text, bytea),
  public.revocar_lector(uuid, uuid), public.revocar_caja(uuid, uuid),
  public.usuario_por_correo(text), public.listar_negocios(uuid),
  public.autorizar_nueva_clave(uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function
  interno.exigir_administrador(uuid, uuid), interno.exigir_superadmin(uuid),
  interno.usuario_por_correo(text), interno.listar_negocios(),
  public.es_superadmin(uuid), public.crear_negocio(uuid, uuid, text, text, text),
  public.crear_sucursal(uuid, uuid, text, text), public.vincular_lector(uuid, uuid, text, bytea),
  public.revocar_lector(uuid, uuid), public.revocar_caja(uuid, uuid),
  public.usuario_por_correo(text), public.listar_negocios(uuid),
  public.autorizar_nueva_clave(uuid, uuid, uuid)
  to service_role;
