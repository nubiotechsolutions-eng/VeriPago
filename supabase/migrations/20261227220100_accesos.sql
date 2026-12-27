-- El superadmin consulta los accesos de un negocio para ayudar a recuperarlos.
-- Solo salen nombres e identificadores: el servidor recalcula los códigos con
-- su secreto y los compara con el hash. Cada consulta queda en auditoría.
create function public.accesos_negocio(p_actor uuid, p_id uuid) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform interno.exigir_superadmin(p_actor);
  if not exists (select 1 from public.negocios where id = p_id) then
    raise exception 'no existe' using errcode = 'P0002';
  end if;
  insert into public.auditoria (actor_id, accion, negocio_id, entidad_id)
    values (p_actor, 'ver_accesos', p_id, p_id);
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id, 'nombre', s.nombre,
      'conCelular', exists (select 1 from public.dispositivos d where d.sucursal_id = s.id and d.revocado_en is null),
      'cajas', (
        select coalesce(jsonb_agg(t.nombre order by t.nombre), '[]')
        from public.terminales t where t.sucursal_id = s.id and t.revocado_en is null
      ),
      'codigos', (
        select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'nombre', c.nombre, 'hash', encode(c.codigo_hash, 'hex')) order by c.creado_en desc), '[]')
        from public.codigos_vinculacion c where c.sucursal_id = s.id and c.usado_en is null and c.vence_en > now()
      )
    ) order by s.nombre), '[]')
    from public.sucursales s where s.negocio_id = p_id
  );
end
$$;
revoke all on function public.accesos_negocio(uuid, uuid) from public, anon, authenticated;
grant execute on function public.accesos_negocio(uuid, uuid) to service_role;
