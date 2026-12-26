-- Límite de solicitudes por ventana fija. La clave llega ya resumida (hash),
-- así que no se guardan direcciones IP.

create table interno.limites_solicitudes (
  clave text not null check (length(clave) <= 100),
  ventana timestamptz not null,
  cuenta integer not null default 1,
  primary key (clave, ventana)
);
create index limites_solicitudes_ventana_idx on interno.limites_solicitudes (ventana);
alter table interno.limites_solicitudes enable row level security;
revoke all on interno.limites_solicitudes from public, anon, authenticated, service_role;

create function interno.consumir_solicitud(
  p_clave text, p_limite integer, p_ventana_segundos integer
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_cuenta integer;
begin
  insert into interno.limites_solicitudes as l (clave, ventana)
  values (
    p_clave,
    to_timestamp(floor(extract(epoch from now()) / p_ventana_segundos) * p_ventana_segundos)
  )
  on conflict (clave, ventana) do update set cuenta = l.cuenta + 1
  returning cuenta into v_cuenta;

  -- Limpieza por partes al abrir una ventana nueva.
  if v_cuenta = 1 then
    delete from interno.limites_solicitudes
    where (clave, ventana) in (
      select clave, ventana from interno.limites_solicitudes
      where ventana < now() - interval '1 hour'
      limit 100 for update skip locked
    );
  end if;

  return v_cuenta <= p_limite;
end
$$;

-- La API solo publica "public": esta es la entrada para el servidor.
create function public.consumir_solicitud(
  p_clave text, p_limite integer, p_ventana_segundos integer
) returns boolean
language sql set search_path = '' as $$
  select interno.consumir_solicitud(p_clave, p_limite, p_ventana_segundos)
$$;

grant usage on schema interno to service_role;
revoke all on function
  interno.consumir_solicitud(text, integer, integer),
  public.consumir_solicitud(text, integer, integer)
  from public, anon, authenticated;
grant execute on function
  interno.consumir_solicitud(text, integer, integer),
  public.consumir_solicitud(text, integer, integer)
  to service_role;
