-- Bloqueo tras 5 intentos fallidos en 15 minutos: ingreso y código de caja.
-- La clave llega resumida (hash), así que no se guardan direcciones IP.
create table interno.bloqueos (
  clave text primary key check (length(clave) <= 100),
  id uuid not null unique default gen_random_uuid(),
  tipo text not null check (tipo in ('ingreso', 'codigo')),
  -- Solo si el correo intentado tiene cuenta: no se guarda lo que escriba un extraño.
  usuario_id uuid references auth.users (id) on delete cascade,
  fallos integer not null default 1,
  desde timestamptz not null default now(),
  bloqueado_hasta timestamptz
);
create index bloqueos_desde_idx on interno.bloqueos (desde);
create index bloqueos_usuario_idx on interno.bloqueos (usuario_id);
alter table interno.bloqueos enable row level security;
revoke all on interno.bloqueos from public, anon, authenticated, service_role;

create function interno.segundos_bloqueo(p_clave text) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select greatest(ceil(extract(epoch from bloqueado_hasta - now())), 0)::integer
    from interno.bloqueos where clave = p_clave and bloqueado_hasta is not null
  ), 0)
$$;

-- Devuelve los segundos de bloqueo, o 0 si aún puede intentar.
create function interno.anotar_fallo(p_clave text, p_tipo text, p_correo text) returns integer
language plpgsql security definer set search_path = '' as $$
begin
  delete from interno.bloqueos where clave in (
    select clave from interno.bloqueos where desde < now() - interval '1 hour' limit 100 for update skip locked
  );
  insert into interno.bloqueos as b (clave, tipo, usuario_id)
    values (p_clave, p_tipo, case when p_correo is not null then interno.usuario_por_correo(p_correo) end)
  on conflict (clave) do update set
    fallos = case when b.desde < now() - interval '15 minutes' then 1 else b.fallos + 1 end,
    desde = case when b.desde < now() - interval '15 minutes' then now() else b.desde end,
    bloqueado_hasta = case
      when b.bloqueado_hasta > now() then b.bloqueado_hasta
      when b.desde >= now() - interval '15 minutes' and b.fallos + 1 >= 5 then now() + interval '15 minutes'
    end;
  return interno.segundos_bloqueo(p_clave);
end
$$;

create function interno.listar_bloqueos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', b.id, 'tipo', b.tipo, 'correo', u.email, 'hasta', b.bloqueado_hasta
  ) order by b.bloqueado_hasta desc), '[]')
  from interno.bloqueos b left join auth.users u on u.id = b.usuario_id
  where b.bloqueado_hasta > now()
$$;

create function interno.quitar_bloqueo(p_id uuid) returns text
language sql security definer set search_path = '' as $$
  delete from interno.bloqueos where id = p_id returning tipo
$$;

create function public.segundos_bloqueo(p_clave text) returns integer
language sql stable set search_path = '' as $$ select interno.segundos_bloqueo(p_clave) $$;
create function public.anotar_fallo(p_clave text, p_tipo text, p_correo text default null) returns integer
language sql set search_path = '' as $$ select interno.anotar_fallo(p_clave, p_tipo, p_correo) $$;

create function public.listar_bloqueos(p_actor uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform interno.exigir_superadmin(p_actor);
  return interno.listar_bloqueos();
end
$$;

create function public.desbloquear(p_actor uuid, p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  v_tipo text;
begin
  perform interno.exigir_superadmin(p_actor);
  v_tipo := interno.quitar_bloqueo(p_id);
  if v_tipo is not null then
    insert into public.auditoria (actor_id, accion, entidad_id, detalle)
      values (p_actor, 'desbloquear', p_id, jsonb_build_object('tipo', v_tipo));
  end if;
end
$$;

revoke all on function
  interno.segundos_bloqueo(text), interno.anotar_fallo(text, text, text), interno.listar_bloqueos(), interno.quitar_bloqueo(uuid),
  public.segundos_bloqueo(text), public.anotar_fallo(text, text, text), public.listar_bloqueos(uuid), public.desbloquear(uuid, uuid)
  from public, anon, authenticated;
grant execute on function
  interno.segundos_bloqueo(text), interno.anotar_fallo(text, text, text), interno.listar_bloqueos(), interno.quitar_bloqueo(uuid),
  public.segundos_bloqueo(text), public.anotar_fallo(text, text, text), public.listar_bloqueos(uuid), public.desbloquear(uuid, uuid)
  to service_role;
