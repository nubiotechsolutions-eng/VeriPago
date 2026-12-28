-- A nombre de quién llegan los Yapes de la sucursal, tal como lo muestra Yape.
-- Solo ayuda a explicar por qué un pago no aparece: nunca decide si se confirma.

alter table public.sucursales add column nombre_yape text check (length(trim(nombre_yape)) between 1 and 80);
grant update (nombre_yape) on public.sucursales to service_role;

create function public.guardar_nombre_yape(p_actor uuid, p_sucursal_id uuid, p_nombre text) returns void
language plpgsql set search_path = '' as $$
declare
  v_negocio uuid;
begin
  select negocio_id into v_negocio from public.sucursales where id = p_sucursal_id;
  perform interno.exigir_administrador(p_actor, v_negocio);
  update public.sucursales set nombre_yape = nullif(trim(p_nombre), '') where id = p_sucursal_id;
  insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
    values (p_actor, 'guardar_nombre_yape', v_negocio, p_sucursal_id);
end
$$;
revoke all on function public.guardar_nombre_yape(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.guardar_nombre_yape(uuid, uuid, text) to service_role;

create or replace function public.leer_caja() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'ahora', now(),
    'sucursalId', t.sucursal_id,
    'negocio', n.nombre,
    'sucursal', s.nombre,
    'nombreYape', s.nombre_yape,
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
