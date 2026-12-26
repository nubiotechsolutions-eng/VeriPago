-- Impide repetir nombres: negocios en todo el sistema, sucursales en su negocio
-- y cajas activas en su sucursal. Ignora mayúsculas y espacios sobrantes.
-- Es un control al escribir, no un índice, para no fallar si ya hay repetidos.

create function interno.nombre_comparable(p text) returns text
language sql immutable set search_path = '' as $$
  select lower(regexp_replace(trim(p), '\s+', ' ', 'g'))
$$;

create function interno.exigir_nombre_unico() returns trigger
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
    select exists (select 1 from public.terminales
      where sucursal_id = new.sucursal_id and revocado_en is null
        and interno.nombre_comparable(nombre) = v_nombre) into v_repetido;
    -- Pedir otro código para la misma caja anula el anterior.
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
revoke all on function interno.nombre_comparable(text), interno.exigir_nombre_unico()
  from public, anon, authenticated;

create trigger nombre_unico before insert or update of nombre on public.negocios
  for each row execute function interno.exigir_nombre_unico();
create trigger nombre_unico before insert or update of nombre on public.sucursales
  for each row execute function interno.exigir_nombre_unico();
create trigger nombre_unico before insert on public.codigos_vinculacion
  for each row execute function interno.exigir_nombre_unico();
