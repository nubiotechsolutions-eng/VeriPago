-- El vendedor ya no ve los pagos del local: pregunta por uno concreto (monto y código)
-- y la base le dice si llegó. Al confirmarlo queda atendido por su caja.

alter table public.pagos add column validacion_id uuid;
create unique index pagos_validacion_idx on public.pagos (validacion_id) where validacion_id is not null;

-- p_intento identifica el toque: si la respuesta se pierde, repetir no dice "ya se usó".
create function interno.validar_pago(p_intento uuid, p_monto_centimos bigint, p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c_ventana constant integer := 600;
  c_fallos constant integer := 15;
  v_caja public.terminales;
  v_pago public.pagos;
  v_lector public.dispositivos;
  v_clave text;
  v_ventana timestamptz := to_timestamp(floor(extract(epoch from now()) / c_ventana) * c_ventana);
  v_por text;
begin
  select t.* into v_caja from public.terminales t
    where t.auth_user_id = (select auth.uid()) and t.revocado_en is null
      and t.sucursal_id in (select interno.sucursales_terminal());
  if not found then raise exception 'Caja no vinculada' using errcode = '42501'; end if;
  if p_intento is null or p_monto_centimos is null or p_monto_centimos <= 0 or p_codigo is null or p_codigo !~ '^[0-9]{3}$' then
    raise exception 'Datos inválidos' using errcode = '22023';
  end if;

  select * into v_pago from public.pagos where validacion_id = p_intento and atendido_por = v_caja.id;
  if not found then
    -- Impide adivinar pagos ajenos probando códigos.
    v_clave := 'validar:' || v_caja.id;
    if exists (select 1 from interno.limites_solicitudes where clave = v_clave and ventana = v_ventana and cuenta >= c_fallos) then
      return jsonb_build_object('estado', 'bloqueado', 'minutos',
        ceil(extract(epoch from v_ventana + make_interval(secs => c_ventana) - now()) / 60)::int);
    end if;

    -- Dos cajas a la vez: "skip locked" deja el pago a una sola.
    select * into v_pago from public.pagos
      where sucursal_id = v_caja.sucursal_id and estado = 'recibido'
        and monto_centimos = p_monto_centimos and codigo = p_codigo
        and recibido_en >= now() - interval '2 hours'
      order by recibido_en limit 1 for update skip locked;
    if found then
      update public.pagos set estado = 'atendido', validacion_id = p_intento where id = v_pago.id;
    end if;
  end if;
  if v_pago.id is not null then
    return jsonb_build_object('estado', 'confirmado', 'pagador', v_pago.pagador,
      'montoCentimos', v_pago.monto_centimos, 'recibidoEn', v_pago.recibido_en);
  end if;

  -- Repetir la misma búsqueda mientras se espera cuenta una sola vez.
  if interno.consumir_solicitud(v_clave || ':' || p_monto_centimos || ':' || p_codigo, 1, c_ventana) then
    perform interno.consumir_solicitud(v_clave, c_fallos, c_ventana);
  end if;

  select * into v_pago from public.pagos
    where sucursal_id = v_caja.sucursal_id and monto_centimos = p_monto_centimos and codigo = p_codigo
      and recibido_en >= now() - interval '24 hours'
      and (estado = 'atendido' or recibido_en < now() - interval '2 hours')
    order by estado = 'atendido' desc, recibido_en desc limit 1;
  if v_pago.estado = 'atendido' then
    select nombre into v_por from public.terminales where id = v_pago.atendido_por;
    return jsonb_build_object('estado', 'usado', 'atendidoEn', v_pago.atendido_en, 'atendidoPor', coalesce(v_por, 'Administrador'));
  elsif v_pago.id is not null then
    return jsonb_build_object('estado', 'antiguo', 'recibidoEn', v_pago.recibido_en);
  end if;

  select * into v_lector from public.dispositivos where sucursal_id = v_caja.sucursal_id and revocado_en is null;
  return jsonb_build_object('estado', case
    when v_lector.ultima_senal_en is null or v_lector.ultima_senal_en < now() - interval '13 minutes' then 'sin_senal'
    when v_lector.ultimo_no_reconocido_en > now() - interval '10 minutes' then 'ilegible'
    else 'no_llega' end);
end
$$;

-- "interno" no se publica: esta es la entrada, y quien llama sale siempre de su sesión.
create function public.validar_pago(p_intento uuid, p_monto_centimos bigint, p_codigo text) returns jsonb
language sql security definer set search_path = '' as $$
  select interno.validar_pago(p_intento, p_monto_centimos, p_codigo)
$$;
revoke all on function interno.validar_pago(uuid, bigint, text), public.validar_pago(uuid, bigint, text)
  from public, anon, authenticated, service_role;
grant execute on function public.validar_pago(uuid, bigint, text) to authenticated;

-- La caja solo lee lo que ella misma confirmó hoy, y ya no marca pagos por su cuenta.
create function interno.terminal_actual() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select t.id from public.terminales t
  where t.auth_user_id = (select auth.uid()) and t.revocado_en is null
    and t.sucursal_id in (select interno.sucursales_terminal())
$$;
revoke all on function interno.terminal_actual() from public, anon, service_role;
grant execute on function interno.terminal_actual() to authenticated;

drop policy caja_atiende on public.pagos;
revoke update (estado) on public.pagos from authenticated;
drop policy miembros_y_caja_leen on public.pagos;
create policy miembros_leen on public.pagos for select to authenticated
  using (negocio_id in (select interno.negocios_dueno()) or sucursal_id in (select interno.sucursales_encargado()));
create policy caja_lee_lo_suyo on public.pagos for select to authenticated
  using (atendido_por in (select interno.terminal_actual()) and atendido_en >= (select interno.inicio_hoy()));
