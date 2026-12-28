-- El vendedor sabe que llegó un pago, pero no cuál: solo recibe la hora.

create function public.ultimo_pago_terminal() returns timestamptz
language sql stable security definer set search_path = '' as $$
  select max(g.recibido_en) from public.pagos g where g.sucursal_id in (select interno.sucursales_terminal())
$$;
revoke all on function public.ultimo_pago_terminal() from public, anon, service_role;
grant execute on function public.ultimo_pago_terminal() to authenticated;

create or replace function public.leer_caja() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'ahora', now(),
    'sucursalId', t.sucursal_id,
    'negocio', n.nombre,
    'sucursal', s.nombre,
    'nombreYape', s.nombre_yape,
    'ultimoPagoEn', public.ultimo_pago_terminal(),
    'lector', (
      select jsonb_build_object('ultimaSenalEn', d.ultima_senal_en, 'noReconocidoEn', d.ultimo_no_reconocido_en)
      from public.dispositivos d
      where d.sucursal_id = t.sucursal_id and d.revocado_en is null
    ),
    'pagos', coalesce((
      select jsonb_agg(p order by p."recibidoEn" desc) from (
        select g.id, g.pagador, g.monto_centimos as "montoCentimos", g.codigo, g.estado,
          g.notificado_en as "notificadoEn", g.recibido_en as "recibidoEn",
          case when g.atendido_por_dueno then 'Administrador' else a.nombre end as "atendidoPor"
        from public.pagos g
        left join public.terminales a on a.id = g.atendido_por
        where g.sucursal_id = t.sucursal_id
          and g.recibido_en >= (now() - interval '24 hours')
        order by g.recibido_en desc limit 500
      ) p
    ), '[]'::jsonb)
  )
  from public.terminales t
  join public.sucursales s on s.id = t.sucursal_id
  join public.negocios n on n.id = t.negocio_id
  where t.auth_user_id = (select auth.uid()) and t.revocado_en is null
$$;
