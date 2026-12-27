-- Historial de pagos con filtros. Se ejecuta con los permisos de quien llama:
-- RLS decide qué pagos aparecen.
create function public.buscar_pagos(
  p_desde timestamptz, p_hasta timestamptz, p_sucursal_id uuid default null, p_estado text default null,
  p_busqueda text default null, p_limite int default 50, p_salto int default 0
) returns jsonb
language sql stable set search_path = '' as $$
  with filtrados as materialized (
    select g.id, g.sucursal_id, g.pagador, g.monto_centimos, g.codigo, g.estado, g.recibido_en, g.atendido_por
    from public.pagos g
    where g.recibido_en >= p_desde and g.recibido_en < p_hasta
      and (p_sucursal_id is null or g.sucursal_id = p_sucursal_id)
      and (p_estado is null or g.estado = p_estado)
      and (nullif(trim(p_busqueda), '') is null
        or strpos(coalesce(g.codigo, ''), trim(p_busqueda)) > 0
        or strpos(translate(lower(g.pagador), 'áéíóúü', 'aeiouu'), translate(lower(trim(p_busqueda)), 'áéíóúü', 'aeiouu')) > 0)
  )
  select jsonb_build_object(
    'cantidad', (select count(*) from filtrados),
    'totalCentimos', (select coalesce(sum(monto_centimos), 0) from filtrados),
    'sinAtender', (select count(*) from filtrados where estado = 'recibido'),
    'porDia', coalesce((
      select jsonb_agg(d order by d.dia desc) from (
        select (recibido_en at time zone 'America/Lima')::date as dia, count(*) as cantidad,
          sum(monto_centimos) as "totalCentimos"
        from filtrados group by 1
      ) d
    ), '[]'),
    'pagos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'sucursal', s.nombre, 'pagador', f.pagador, 'montoCentimos', f.monto_centimos, 'codigo', f.codigo,
        'recibidoEn', f.recibido_en, 'atendido', f.estado = 'atendido', 'atendidoPor', t.nombre
      ) order by f.recibido_en desc, f.id)
      from (
        select * from filtrados order by recibido_en desc, id
        limit least(greatest(p_limite, 0), 10000) offset greatest(p_salto, 0)
      ) f
      join public.sucursales s on s.id = f.sucursal_id
      left join public.terminales t on t.id = f.atendido_por
    ), '[]')
  )
$$;
revoke all on function public.buscar_pagos(timestamptz, timestamptz, uuid, text, text, int, int) from public, anon, service_role;
grant execute on function public.buscar_pagos(timestamptz, timestamptz, uuid, text, text, int, int) to authenticated;
