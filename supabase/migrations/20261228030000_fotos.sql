-- La foto con la que el vendedor confirmó un pago, para que el administrador la vea por 90 días.
-- El depósito es privado y sin políticas: solo el servidor sube, lee y borra.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('comprobantes', 'comprobantes', false, 1048576, '{image/jpeg}');

alter table public.pagos add column foto_en timestamptz;
create index pagos_foto_idx on public.pagos (foto_en) where foto_en is not null;
grant update (foto_en) on public.pagos to service_role;

create or replace function public.buscar_pagos(
  p_desde timestamptz, p_hasta timestamptz, p_sucursal_id uuid default null, p_estado text default null,
  p_busqueda text default null, p_limite int default 50, p_salto int default 0
) returns jsonb
language sql stable set search_path = '' as $$
  with filtrados as materialized (
    select g.id, g.sucursal_id, g.pagador, g.monto_centimos, g.codigo, g.estado, g.recibido_en, g.atendido_por, g.atendido_por_dueno, g.foto_en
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
        'recibidoEn', f.recibido_en, 'atendido', f.estado = 'atendido', 'atendidoPor', case when f.atendido_por_dueno then 'Administrador' else t.nombre end,
        'conFoto', coalesce(f.foto_en > now() - interval '90 days', false)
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
