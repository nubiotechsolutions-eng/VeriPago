begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.u(text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.n(text) returns uuid language sql immutable as $$ select ('aaaaaaaa-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.como(p text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(p), 'role', 'authenticated')::text, true) $$;
grant execute on function pg_temp.u(text), pg_temp.n(text), pg_temp.como(text) to authenticated, service_role;
grant usage on schema extensions to service_role;

-- a1: dueño de A. b1: dueño de B. e1 a e4: equipos.
insert into auth.users (id, email) select pg_temp.u(x), x || '@example.com' from unnest('{a1,b1}'::text[]) x;
insert into auth.users (id, email) select pg_temp.u(x), x || '@cajas.invalid' from unnest('{e1,e2,e3,e4}'::text[]) x;
insert into public.negocios (id, nombre) values (pg_temp.n('0a'), 'A'), (pg_temp.n('0b'), 'B');
insert into public.sucursales (id, negocio_id, nombre) values (pg_temp.n('a1'), pg_temp.n('0a'), 'A1');
insert into public.miembros (negocio_id, usuario_id, rol) values (pg_temp.n('0a'), pg_temp.u('a1'), 'dueno'), (pg_temp.n('0b'), pg_temp.u('b1'), 'dueno');
create function pg_temp.ana() returns uuid language sql security definer as $$ select id from public.terminales where nombre = 'Ana' and revocado_en is null $$;
create function pg_temp.vigentes() returns bigint language sql security definer as $$ select count(*) from public.codigos_vinculacion where vence_en > now() $$;
grant execute on function pg_temp.ana(), pg_temp.vigentes() to authenticated, service_role;

set local role service_role;
insert into public.codigos_vinculacion (id, negocio_id, sucursal_id, tipo, nombre, codigo_hash, vence_en)
  values (pg_temp.n('01'), pg_temp.n('0a'), pg_temp.n('a1'), 'terminal', 'Ana', sha256('uno'), 'infinity');
select ok(public.canjear_codigo_caja(sha256('uno'), pg_temp.u('e1')), 'el código vincula');
select is(pg_temp.vigentes(), 1::bigint, 'y sigue vigente para verlo');
select set_config('prueba.ana', pg_temp.ana()::text, true);
select ok(public.canjear_codigo_caja(sha256('uno'), pg_temp.u('e2')), 'sirve otra vez en otro equipo');
select is(pg_temp.ana()::text, current_setting('prueba.ana'), 'es el mismo vendedor, con su historial');
reset role;
select is((select count(*)::int from public.terminales), 1, 'no se duplica');
select is((select count(*)::int from auth.users where id = pg_temp.u('e1')), 0, 'la cuenta del equipo anterior se borra');
select pg_temp.como('e1');
set local role authenticated;
select is(public.leer_caja(), null, 'el equipo anterior queda fuera');
select pg_temp.como('e2');
select isnt(public.leer_caja(), null, 'el nuevo entra');
select throws_ok('select codigo_hash from public.codigos_vinculacion', '42501', null, 'el vendedor no ve su código');
reset role;

-- Cambiarlo.
set local role service_role;
select throws_ok($$select public.cambiar_codigo(pg_temp.u('b1'), pg_temp.ana(), pg_temp.n('02'), sha256('dos'))$$, '42501', null, 'otro dueño no lo cambia');
select throws_ok($$select public.cambiar_codigo(pg_temp.u('e2'), pg_temp.ana(), pg_temp.n('02'), sha256('dos'))$$, '42501', null, 'ni el vendedor');
select lives_ok($$select public.cambiar_codigo(pg_temp.u('a1'), pg_temp.ana(), pg_temp.n('02'), sha256('dos'))$$, 'el dueño lo cambia');
select is(pg_temp.vigentes(), 1::bigint, 'queda uno solo');
select ok(not public.canjear_codigo_caja(sha256('uno'), pg_temp.u('e3')), 'el anterior ya no sirve');
select public.anular_codigo(pg_temp.u('a1'), pg_temp.n('02'));
select is(pg_temp.vigentes(), 1::bigint, 'el de un vinculado no se pierde por accidente');
select throws_ok($$insert into public.codigos_vinculacion (negocio_id, sucursal_id, tipo, nombre, codigo_hash)
  values (pg_temp.n('0a'), pg_temp.n('a1'), 'terminal', ' ANA ', sha256('x'))$$, '23505', null, 'otro vendedor no repite el nombre');
reset role;
select pg_temp.como('e2');
set local role authenticated;
select isnt(public.leer_caja(), null, 'cambiar el código no saca al equipo vinculado');
reset role;
set local role service_role;
select ok(public.canjear_codigo_caja(sha256('dos'), pg_temp.u('e3')), 'el nuevo código sí sirve');

-- Quitar al vendedor.
select public.revocar_caja(pg_temp.u('a1'), pg_temp.ana());
select is(pg_temp.vigentes(), 0::bigint, 'quitar al vendedor anula su código');
select ok(not public.canjear_codigo_caja(sha256('dos'), pg_temp.u('e4')), 'y no puede volver a entrar');
reset role;

select * from finish();
rollback;
