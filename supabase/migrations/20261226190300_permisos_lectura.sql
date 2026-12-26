-- Quién puede leer qué. Nadie escribe desde el navegador en esta fase.
-- Estar autenticado no basta: siempre se comprueba la pertenencia.

-- "security definer" permite comprobar la pertenencia sin dar acceso a las
-- tablas. Viven en "interno", que la API no publica.
create function interno.negocios_dueno() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.negocio_id
  from public.miembros m
  where m.usuario_id = (select auth.uid()) and m.activo and m.rol = 'dueno'
$$;

create function interno.sucursales_encargado() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select ms.sucursal_id
  from public.miembro_sucursales ms
  join public.miembros m on m.id = ms.miembro_id
  where m.usuario_id = (select auth.uid()) and m.activo and m.rol = 'encargado'
$$;

create function interno.sucursales_terminal() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select t.sucursal_id
  from public.terminales t
  where t.auth_user_id = (select auth.uid()) and t.revocado_en is null
$$;

create function interno.inicio_hoy() returns timestamptz
language sql stable set search_path = '' as $$
  select date_trunc('day', now() at time zone 'America/Lima') at time zone 'America/Lima'
$$;

create function interno.puede_escuchar(p_tema text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.sucursales s
    where 'sucursal:' || s.id = p_tema
      and (
        s.negocio_id in (select interno.negocios_dueno())
        or s.id in (select interno.sucursales_encargado())
        or s.id in (select interno.sucursales_terminal())
      )
  )
$$;

revoke all on all functions in schema interno from public, anon, authenticated, service_role;
grant execute on all functions in schema interno to authenticated;

create policy dueno_lee on public.negocios for select to authenticated
  using (id in (select interno.negocios_dueno()));
create policy dueno_lee on public.sucursales for select to authenticated
  using (negocio_id in (select interno.negocios_dueno()));
create policy dueno_lee on public.miembros for select to authenticated
  using (negocio_id in (select interno.negocios_dueno()));
create policy dueno_lee on public.miembro_sucursales for select to authenticated
  using (negocio_id in (select interno.negocios_dueno()));
create policy dueno_lee on public.dispositivos for select to authenticated
  using (negocio_id in (select interno.negocios_dueno()));
create policy dueno_lee on public.terminales for select to authenticated
  using (negocio_id in (select interno.negocios_dueno()));
create policy dueno_lee on public.avisos_no_reconocidos for select to authenticated
  using (negocio_id in (select interno.negocios_dueno()));

create policy miembros_y_caja_leen on public.pagos for select to authenticated
  using (
    negocio_id in (select interno.negocios_dueno())
    or sucursal_id in (select interno.sucursales_encargado())
    or (
      sucursal_id in (select interno.sucursales_terminal())
      and recibido_en >= (select interno.inicio_hoy())
    )
  );

grant select on public.negocios, public.sucursales, public.miembros,
  public.miembro_sucursales, public.terminales, public.pagos,
  public.avisos_no_reconocidos to authenticated;
-- Sin credencial_hash: ni el dueño puede leerlo.
grant select (id, negocio_id, sucursal_id, nombre, ultima_senal_en, version_app,
  bateria, permiso_notificaciones, revocado_en, creado_en)
  on public.dispositivos to authenticated;

-- Canales privados. Sin política de escritura, un navegador no puede emitir.
create policy veripago_escucha_sucursal on realtime.messages for select to authenticated
  using (
    realtime.messages.extension = 'broadcast'
    and (select interno.puede_escuchar((select realtime.topic())))
  );
