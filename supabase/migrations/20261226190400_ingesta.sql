-- Escritura de avisos. Solo la usa el servidor (service_role).

-- El aviso en vivo sale en la misma transacción que guarda el pago y no lleva
-- datos: la caja los consulta aparte con sus propios permisos.
create function interno.avisar_sucursal() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send('{}'::jsonb, 'novedad', 'sucursal:' || new.sucursal_id, true);
  return null;
end
$$;
revoke all on function interno.avisar_sucursal() from public, anon, authenticated, service_role;

create trigger avisar_pago after insert on public.pagos
  for each row execute function interno.avisar_sucursal();
create trigger avisar_no_reconocido after insert on public.avisos_no_reconocidos
  for each row execute function interno.avisar_sucursal();

-- Permisos mínimos: un pago no se edita ni se borra.
grant select on public.dispositivos to service_role;
grant update (ultima_senal_en, version_app, bateria, permiso_notificaciones)
  on public.dispositivos to service_role;
grant select, insert on public.pagos, public.avisos_no_reconocidos to service_role;

-- Negocio y sucursal salen siempre del dispositivo, nunca de quien llama.
-- p_ventana_segundos es para lectores sin identificador de evento (MacroDroid).
create function public.guardar_pago(
  p_dispositivo_id uuid,
  p_evento_id uuid,
  p_origen text,
  p_pagador text,
  p_monto_centimos bigint,
  p_codigo text,
  p_notificado_en timestamptz,
  p_ventana_segundos integer default null
) returns text
language plpgsql set search_path = '' as $$
declare
  v_disp public.dispositivos;
begin
  update public.dispositivos set ultima_senal_en = now()
  where id = p_dispositivo_id and revocado_en is null
  returning * into v_disp;
  if not found then return 'revocado'; end if;

  -- El update anterior bloquea la fila: dos avisos del mismo celular se
  -- atienden uno tras otro y esta búsqueda no puede cruzarse.
  if p_ventana_segundos is not null and exists (
    select 1 from public.pagos p
    where p.dispositivo_id = v_disp.id
      and p.origen = p_origen
      and p.pagador = p_pagador
      and p.monto_centimos = p_monto_centimos
      and p.codigo is not distinct from p_codigo
      and p.recibido_en > clock_timestamp() - make_interval(secs => p_ventana_segundos)
  ) then
    return 'duplicado';
  end if;

  insert into public.pagos (
    negocio_id, sucursal_id, dispositivo_id, evento_id, origen,
    pagador, monto_centimos, codigo, notificado_en, recibido_en
  ) values (
    v_disp.negocio_id, v_disp.sucursal_id, v_disp.id, p_evento_id, p_origen,
    p_pagador, p_monto_centimos, p_codigo, p_notificado_en, clock_timestamp()
  )
  on conflict (dispositivo_id, evento_id) do nothing;

  return case when found then 'guardado' else 'duplicado' end;
end
$$;

create function public.guardar_aviso_no_reconocido(
  p_dispositivo_id uuid,
  p_evento_id uuid,
  p_origen text,
  p_titulo text,
  p_texto text,
  p_notificado_en timestamptz,
  p_ventana_segundos integer default null
) returns text
language plpgsql set search_path = '' as $$
declare
  v_disp public.dispositivos;
begin
  update public.dispositivos set ultima_senal_en = now()
  where id = p_dispositivo_id and revocado_en is null
  returning * into v_disp;
  if not found then return 'revocado'; end if;

  if p_ventana_segundos is not null and exists (
    select 1 from public.avisos_no_reconocidos a
    where a.dispositivo_id = v_disp.id
      and a.origen = p_origen
      and a.titulo = p_titulo
      and a.texto = p_texto
      and a.recibido_en > clock_timestamp() - make_interval(secs => p_ventana_segundos)
  ) then
    return 'duplicado';
  end if;

  insert into public.avisos_no_reconocidos (
    negocio_id, sucursal_id, dispositivo_id, evento_id, origen,
    titulo, texto, notificado_en, recibido_en
  ) values (
    v_disp.negocio_id, v_disp.sucursal_id, v_disp.id, p_evento_id, p_origen,
    p_titulo, p_texto, p_notificado_en, clock_timestamp()
  )
  on conflict (dispositivo_id, evento_id) do nothing;

  return case when found then 'guardado' else 'duplicado' end;
end
$$;

create function public.registrar_senal(
  p_dispositivo_id uuid,
  p_version_app text default null,
  p_bateria smallint default null,
  p_permiso_notificaciones boolean default null
) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.dispositivos set
    ultima_senal_en = now(),
    version_app = coalesce(p_version_app, version_app),
    bateria = coalesce(p_bateria, bateria),
    permiso_notificaciones = coalesce(p_permiso_notificaciones, permiso_notificaciones)
  where id = p_dispositivo_id and revocado_en is null;
  return found;
end
$$;

revoke all on function
  public.guardar_pago(uuid, uuid, text, text, bigint, text, timestamptz, integer),
  public.guardar_aviso_no_reconocido(uuid, uuid, text, text, text, timestamptz, integer),
  public.registrar_senal(uuid, text, smallint, boolean)
  from public, anon, authenticated;
grant execute on function
  public.guardar_pago(uuid, uuid, text, text, bigint, text, timestamptz, integer),
  public.guardar_aviso_no_reconocido(uuid, uuid, text, text, text, timestamptz, integer),
  public.registrar_senal(uuid, text, smallint, boolean)
  to service_role;
