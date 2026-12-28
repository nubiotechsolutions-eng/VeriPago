-- Celulares que reciben una notificación al llegar un Yape, aunque la app esté cerrada.
-- Se guarda el equipo, no el permiso: a quién le toca se decide en cada pago.

create table public.suscripciones_push (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  -- Al cerrar la sesión, ese equipo deja de recibir.
  sesion_id uuid not null,
  -- Solo los servicios de Google, Apple, Mozilla y Microsoft: el servidor no llama a otra dirección.
  destino text not null unique check (length(destino) <= 1000 and destino ~
    '^https://(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/'),
  clave text not null check (clave ~ '^[A-Za-z0-9_-]{87}=?$'),
  secreto text not null check (secreto ~ '^[A-Za-z0-9_-]{22}={0,2}$'),
  creado_en timestamptz not null default now()
);
create index suscripciones_push_usuario_idx on public.suscripciones_push (usuario_id);
alter table public.suscripciones_push enable row level security;
revoke all on public.suscripciones_push from public, anon, authenticated, service_role;
grant select (id), delete on public.suscripciones_push to service_role;

create function public.guardar_suscripcion(p_destino text, p_clave text, p_secreto text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c_maximo constant integer := 10;
  v_usuario uuid := (select auth.uid());
  v_sesion uuid := ((select auth.jwt()) ->> 'session_id')::uuid;
begin
  if v_usuario is null or v_sesion is null then raise exception 'sin sesión' using errcode = '42501'; end if;
  -- Si otra persona entra en el mismo equipo, pasa a ser suyo.
  insert into public.suscripciones_push (usuario_id, sesion_id, destino, clave, secreto)
    values (v_usuario, v_sesion, p_destino, p_clave, p_secreto)
    on conflict (destino) do update set usuario_id = excluded.usuario_id, sesion_id = excluded.sesion_id,
      clave = excluded.clave, secreto = excluded.secreto, creado_en = now();
  delete from public.suscripciones_push p where not exists (select 1 from auth.sessions s where s.id = p.sesion_id);
  delete from public.suscripciones_push where id in (
    select id from public.suscripciones_push where usuario_id = v_usuario order by creado_en desc, id offset c_maximo);
end
$$;

-- Mismas reglas que el aviso en vivo. "es_vendedor" decide si el mensaje lleva datos.
create function public.destinatarios_push(p_dispositivo_id uuid)
returns table (id uuid, destino text, clave text, secreto text, es_vendedor boolean, sucursal text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.destino, p.clave, p.secreto, t.id is not null,
    case when (select count(*) from public.sucursales o where o.negocio_id = s.negocio_id) > 1 then s.nombre end
  from public.dispositivos d
  join public.sucursales s on s.id = d.sucursal_id
  join public.negocios n on n.id = s.negocio_id and n.estado <> 'suspendido'
  cross join public.suscripciones_push p
  join auth.sessions x on x.id = p.sesion_id and x.user_id = p.usuario_id
  left join public.terminales t on t.auth_user_id = p.usuario_id and t.sucursal_id = s.id and t.revocado_en is null
  where d.id = p_dispositivo_id and (
    t.id is not null
    or exists (select 1 from public.miembros m
      where m.usuario_id = p.usuario_id and m.negocio_id = s.negocio_id and m.activo and m.rol = 'dueno')
    or exists (select 1 from public.miembros m join public.miembro_sucursales ms on ms.miembro_id = m.id
      where m.usuario_id = p.usuario_id and ms.sucursal_id = s.id and m.activo and m.rol = 'encargado')
  )
$$;

revoke all on function public.guardar_suscripcion(text, text, text), public.destinatarios_push(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.guardar_suscripcion(text, text, text) to authenticated;
grant execute on function public.destinatarios_push(uuid) to service_role;
