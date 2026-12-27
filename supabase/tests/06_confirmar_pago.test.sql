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
insert into public.vendedores (negocio_id, sucursal_id, nombre) values (pg_temp.n('0a'), pg_temp.n('a1'), 'Ana');

set local role service_role;
select public.guardar_pago(pg_temp.n('d1'), gen_random_uuid(), 'yape', 'Persona*', 100 * x, '00' || x, null) from generate_series(1, 3) x;
select public.guardar_pago(pg_temp.n('d2'), gen_random_uuid(), 'yape', 'Persona*', 900, '009', null);
reset role;
create function pg_temp.pago(text) returns uuid language sql security definer as $$ select id from public.pagos where codigo = $1 $$;
create function pg_temp.ana() returns uuid language sql security definer as $$ select id from public.vendedores where nombre = 'Ana' $$;
grant execute on function pg_temp.pago(text), pg_temp.ana() to authenticated, service_role;
select pg_temp.como('a3');
set local role authenticated;
select public.abrir_turno(pg_temp.ana(), 5000);
reset role;

-- Permisos.
set local role service_role;
select throws_ok($$select public.confirmar_pago(pg_temp.u('a1'), pg_temp.pago('009'))$$, '42501', null, 'un dueño no confirma pagos de otro negocio');
select throws_ok($$select public.confirmar_pago(pg_temp.u('a3'), pg_temp.pago('001'))$$, '42501', null, 'una caja no confirma como administrador');
select throws_ok($$select public.confirmar_pago(pg_temp.u('a5'), pg_temp.pago('001'))$$, '42501', null, 'ni un encargado');
select throws_ok($$select public.confirmar_pago(pg_temp.u('a1'), gen_random_uuid())$$, '42501', null, 'ni un pago que no existe');
select ok(public.confirmar_pago(pg_temp.u('a1'), pg_temp.pago('001')), 'el dueño confirma su pago');
select ok(not public.confirmar_pago(pg_temp.u('a2'), pg_temp.pago('001')), 'la segunda vez no cambia nada');
reset role;
select is((select count(*)::int from public.auditoria where accion = 'confirmar_pago'), 1, 'queda anotado una sola vez');
select ok((select estado = 'atendido' and atendido_en is not null and atendido_por is null and turno_id is null
  from public.pagos where codigo = '001'), 'queda atendido, sin caja ni turno');

-- La caja sigue igual, y no puede hacerse pasar por el administrador.
select pg_temp.como('a3');
set local role authenticated;
select throws_ok($$update public.pagos set atendido_por_dueno = true$$, '42501', null, 'la caja no escribe la marca del dueño');
select throws_ok($$select public.confirmar_pago(pg_temp.u('a1'), pg_temp.pago('002'))$$, '42501', null, 'ni llama a la función');
select is(public.validar_pago(gen_random_uuid(), 100, '001') ->> 'atendidoPor', 'Administrador', 'lo confirmado por el dueño ya no se usa');
select is(public.validar_pago(gen_random_uuid(), 200, '002') ->> 'estado', 'confirmado', 'la caja valida el suyo');
select is((select jsonb_object_agg(p ->> 'codigo', p ->> 'atendidoPor') from jsonb_array_elements(public.leer_caja() -> 'pagos') p),
  '{"002": "Caja"}'::jsonb, 'la caja solo ve el suyo');
reset role;
select is((select array_agg(codigo) from public.pagos where turno_id is not null), array['002'], 'el turno solo suma lo que atendió la caja');
select pg_temp.como('a1');
set local role authenticated;
select is((select jsonb_object_agg(p ->> 'codigo', p ->> 'atendidoPor')
  from jsonb_array_elements(public.buscar_pagos(now() - interval '1 day', now() + interval '1 day') -> 'pagos') p),
  '{"001": "Administrador", "002": "Caja", "003": null}'::jsonb, 'el historial también');
reset role;

-- Quitar un código sin usar.
insert into public.codigos_vinculacion (id, negocio_id, sucursal_id, tipo, nombre, codigo_hash)
  values (pg_temp.n('f1'), pg_temp.n('0a'), pg_temp.n('a1'), 'terminal', 'Luis', sha256('luis'));
insert into auth.users (id, email) values (pg_temp.u('c9'), 'c9@example.com');
set local role service_role;
select throws_ok($$select public.anular_codigo(pg_temp.u('a3'), pg_temp.n('f1'))$$, '42501', null, 'una caja no quita códigos');
select lives_ok($$select public.anular_codigo(pg_temp.u('a1'), pg_temp.n('f1'))$$, 'el dueño quita el código');
select ok(not public.canjear_codigo_caja(sha256('luis'), pg_temp.u('c9')), 'el código quitado ya no vincula');
reset role;
select is((select count(*)::int from public.terminales where nombre = 'Luis'), 0, 'ni crea la caja');

-- Desactivado, el dueño ya no puede.
set local role service_role;
select public.desactivar_negocio(pg_temp.u('f1'), pg_temp.n('0a'), 'm');
select throws_ok($$select public.confirmar_pago(pg_temp.u('a1'), pg_temp.pago('003'))$$, '42501', null, 'con el negocio desactivado no confirma');
reset role;

select * from finish();
rollback;
