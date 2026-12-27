begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.u(text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.n(text) returns uuid language sql immutable as $$ select ('aaaaaaaa-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.como(p text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(p), 'role', 'authenticated')::text, true) $$;
grant execute on function pg_temp.u(text), pg_temp.n(text), pg_temp.como(text) to service_role, authenticated;
grant usage on schema extensions to service_role;

-- a1: solo A. a2: A y B. a5: encargado de A. f1: superadmin y dueño de A. a3/a4: cajas de A. b3: caja de B.
insert into auth.users (id, email) select pg_temp.u(x), x || '@example.com' from unnest('{a1,a2,a3,a4,a5,b3,f1}'::text[]) x;
insert into public.superadmins (usuario_id) values (pg_temp.u('f1'));
insert into public.negocios (id, nombre, estado) values (pg_temp.n('0a'), 'Bodega A', 'activo'), (pg_temp.n('0b'), 'Bodega B', 'prueba');
insert into public.sucursales (id, negocio_id, nombre) values (pg_temp.n('a1'), pg_temp.n('0a'), 'A1'), (pg_temp.n('b1'), pg_temp.n('0b'), 'B1');
insert into public.miembros (id, negocio_id, usuario_id, rol) values
  (gen_random_uuid(), pg_temp.n('0a'), pg_temp.u('a1'), 'dueno'), (gen_random_uuid(), pg_temp.n('0a'), pg_temp.u('a2'), 'dueno'),
  (gen_random_uuid(), pg_temp.n('0a'), pg_temp.u('f1'), 'dueno'), (gen_random_uuid(), pg_temp.n('0b'), pg_temp.u('a2'), 'dueno'),
  (pg_temp.n('e1'), pg_temp.n('0a'), pg_temp.u('a5'), 'encargado');
insert into public.miembro_sucursales values (pg_temp.n('0a'), pg_temp.n('e1'), pg_temp.n('a1'));
insert into public.terminales (id, negocio_id, sucursal_id, auth_user_id, nombre, revocado_en) values
  (pg_temp.n('c1'), pg_temp.n('0a'), pg_temp.n('a1'), pg_temp.u('a3'), 'Caja', null),
  (pg_temp.n('c2'), pg_temp.n('0a'), pg_temp.n('a1'), pg_temp.u('a4'), 'Vieja', now()),
  (pg_temp.n('c3'), pg_temp.n('0b'), pg_temp.n('b1'), pg_temp.u('b3'), 'Caja', null);
insert into public.dispositivos (id, negocio_id, sucursal_id, nombre, credencial_hash) values
  (pg_temp.n('d1'), pg_temp.n('0a'), pg_temp.n('a1'), 'L', sha256('a')), (pg_temp.n('d2'), pg_temp.n('0b'), pg_temp.n('b1'), 'L', sha256('b'));
insert into public.codigos_vinculacion (negocio_id, sucursal_id, tipo, nombre, codigo_hash)
  values (pg_temp.n('0a'), pg_temp.n('a1'), 'terminal', 'Otra', sha256('codigo'));
insert into public.vendedores (negocio_id, sucursal_id, nombre) values (pg_temp.n('0a'), pg_temp.n('a1'), 'Ana');

set local role service_role;
select public.guardar_pago(d, gen_random_uuid(), 'yape', 'Persona*', 100, '007', null) from unnest(array[pg_temp.n('d1'), pg_temp.n('d2')]) d;
select public.guardar_aviso_no_reconocido(pg_temp.n('d1'), gen_random_uuid(), 'yape', 't', 'x', null);
reset role;
create function pg_temp.ana() returns uuid language sql security definer as $$ select id from public.vendedores where nombre = 'Ana' $$;
grant execute on function pg_temp.ana() to authenticated;
select pg_temp.como('a3');
set local role authenticated;
select public.abrir_turno(pg_temp.ana(), 5000);
select public.registrar_movimiento(gen_random_uuid(), 'venta', 100, null);
select is(public.validar_pago(gen_random_uuid(), 100, '007') ->> 'estado', 'confirmado', 'la caja valida un pago');
reset role;

-- Permisos.
set local role service_role;
select throws_ok(format('select public.%s(pg_temp.u(''a1''), pg_temp.n(''0a''), ''m'')', f), '42501', null, 'un dueño no puede ' || f)
  from unnest('{desactivar_negocio,reactivar_negocio}'::text[]) f;
select throws_ok($$select public.eliminar_negocio(pg_temp.u('a1'), pg_temp.n('0a'), 'Bodega A', 'm')$$, '42501', null, 'ni eliminar');
select throws_ok($$select public.accesos_negocio(pg_temp.u('a1'), pg_temp.n('0a'))$$, '42501', null, 'ni ver accesos como superadmin');
select is(
  (select x - 'id' #- '{codigos,0,id}' from jsonb_array_elements(public.accesos_negocio(pg_temp.u('f1'), pg_temp.n('0a'))) x),
  jsonb_build_object('nombre', 'A1', 'conCelular', true, 'cajas', '["Caja"]'::jsonb,
    'codigos', jsonb_build_array(jsonb_build_object('nombre', 'Otra', 'vinculado', false, 'hash', encode(sha256('codigo'), 'hex')))),
  'el superadmin ve cajas vigentes y códigos sin usar');
select throws_ok($$select public.desactivar_negocio(pg_temp.u('f1'), pg_temp.n('0a'), '  ')$$, '22023', null, 'pide motivo');
select throws_ok($$select public.eliminar_negocio(pg_temp.u('f1'), pg_temp.n('0a'), 'Bodega A', 'm')$$, '55000', null, 'no elimina un negocio activo');

-- Desactivar.
select lives_ok($$select public.desactivar_negocio(pg_temp.u('f1'), pg_temp.n('0a'), 'no pagó')$$, 'el superadmin desactiva');
select lives_ok($$select public.desactivar_negocio(pg_temp.u('f1'), pg_temp.n('0a'), 'otra vez')$$, 'repetir no falla');
select throws_ok($$select public.crear_sucursal(pg_temp.u('a1'), pg_temp.n('0a'), 'X', null)$$, '42501', null, 'el dueño ya no administra');
select is(public.canjear_codigo_caja(sha256('codigo'), pg_temp.u('b3')), false, 'no se vinculan cajas nuevas');
select is(public.guardar_pago(pg_temp.n('d1'), gen_random_uuid(), 'yape', 'Otra*', 200, '008', null), 'guardado', 'los pagos se siguen guardando');
reset role;
select is((select count(*) from public.auditoria where accion = 'ver_accesos'), 1::bigint, 'ver accesos queda anotado');
select is((select array[estado, estado_anterior] from public.negocios where id = pg_temp.n('0a')), '{suspendido,activo}', 'recuerda el estado anterior');

select pg_temp.como('a1');
set local role authenticated;
select is((select count(*) from public.pagos) + (select count(*) from public.negocios) + (select count(*) from public.sucursales), 0::bigint, 'el dueño no ve nada');
select is(public.negocios_desactivados(), '{Bodega A}', 'pero sabe cuál está desactivado');
select pg_temp.como('a5');
select is((select count(*) from public.pagos), 0::bigint, 'el encargado tampoco ve pagos');
select pg_temp.como('a2');
select is((select string_agg(nombre, ',') from public.negocios), 'Bodega B', 'su otro negocio sigue abierto');
select pg_temp.como('a3');
select is(public.leer_caja(), null, 'la caja no lee');
select throws_ok($$select public.registrar_movimiento(gen_random_uuid(), 'venta', 100, null)$$, '42501', null, 'ni registra efectivo');
select is(public.negocios_desactivados(), '{Bodega A}', 'la caja sabe por qué');
select pg_temp.como('a4');
select is(public.negocios_desactivados(), '{}', 'una caja quitada no');
select pg_temp.como('b3');
select is(public.negocios_desactivados(), '{}', 'ni la de otro negocio');
reset role;

-- Reactivar.
set local role service_role;
select lives_ok($$select public.reactivar_negocio(pg_temp.u('f1'), pg_temp.n('0a'), 'pagó')$$, 'reactiva');
reset role;
select is((select estado from public.negocios where id = pg_temp.n('0a')), 'activo', 'vuelve a su estado anterior');
select pg_temp.como('a1');
set local role authenticated;
select is((select count(*) from public.pagos), 2::bigint, 'el dueño ve también el pago que llegó mientras tanto');
select pg_temp.como('a3');
select isnt(public.leer_caja(), null, 'la caja vuelve sin vincularse otra vez');
reset role;

-- Eliminar.
set local role service_role;
select public.desactivar_negocio(pg_temp.u('f1'), pg_temp.n('0a'), 'se retira');
select throws_ok($$select public.eliminar_negocio(pg_temp.u('f1'), pg_temp.n('0a'), 'Bodega B', 'm')$$, '22023', null, 'exige el nombre exacto');
select is(public.eliminar_negocio(pg_temp.u('f1'), pg_temp.n('0a'), 'Bodega A', 'se retira'), 4, 'elimina 4 cuentas');
select throws_ok($$select public.eliminar_negocio(pg_temp.u('f1'), pg_temp.n('0a'), 'Bodega A', 'm')$$, 'P0002', null, 'ya no existe');
select is(public.guardar_pago(pg_temp.n('d1'), gen_random_uuid(), 'yape', 'X*', 100, '1', null), 'revocado', 'su celular deja de servir');
reset role;

-- Recorre toda tabla con negocio_id: una tabla nueva olvidada hace fallar esto.
create function pg_temp.quedan(p uuid) returns text language plpgsql as $$
declare t text; c bigint; r text := '';
begin
  for t in select a.attrelid::regclass::text from pg_attribute a join pg_class k on k.oid = a.attrelid
    where k.relnamespace = 'public'::regnamespace and k.relkind = 'r' and a.attname = 'negocio_id' order by 1 loop
    execute format('select count(*) from %s where negocio_id = $1', t) into c using p;
    if c > 0 then r := r || t || ' '; end if;
  end loop;
  return r;
end $$;
select is(pg_temp.quedan(pg_temp.n('0a')), '', 'no queda ningún dato del negocio');
select is((select string_agg(email, ',' order by email) from auth.users where id in (select pg_temp.u(x) from unnest('{a1,a2,a3,a4,a5,b3,f1}'::text[]) x)),
  'a2@example.com,b3@example.com,f1@example.com', 'conserva a quien tiene otro negocio y al superadmin');
select is((select count(*) from public.pagos where negocio_id = pg_temp.n('0b')), 1::bigint, 'el otro negocio queda intacto');
select is((select detalle ->> 'nombre' from public.auditoria where accion = 'eliminar_negocio' and entidad_id = pg_temp.n('0a')), 'Bodega A', 'queda constancia');
select ok(not has_table_privilege('service_role', 'public.pagos', 'delete'), 'el servidor no borra pagos por otra vía');

select * from finish();
rollback;
