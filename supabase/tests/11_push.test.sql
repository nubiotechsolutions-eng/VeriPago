begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.u(text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.n(text) returns uuid language sql immutable as $$ select ('aaaaaaaa-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.como(p text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(p), 'role', 'authenticated', 'session_id', pg_temp.n(p))::text, true) $$;
create function pg_temp.anotar(p text) returns void language sql as $$
  select public.guardar_suscripcion('https://fcm.googleapis.com/fcm/send/' || p, repeat('B', 87), repeat('a', 22)) $$;
grant execute on all functions in schema pg_temp to authenticated;

-- a1: dueño de A. a3: vendedor de A1. a4: vendedor de A2. a5: vendedor quitado. b1: dueño de B.
insert into auth.users (id, email) select pg_temp.u(x), x || '@example.com' from unnest('{a1,a3,a4,a5,b1}'::text[]) x;
insert into auth.sessions (id, user_id) select pg_temp.n(x), pg_temp.u(x) from unnest('{a1,a3,a4,a5,b1}'::text[]) x;
insert into public.negocios (id, nombre) values (pg_temp.n('0a'), 'A'), (pg_temp.n('0b'), 'B');
insert into public.sucursales (id, negocio_id, nombre) values (pg_temp.n('01'), pg_temp.n('0a'), 'A1'), (pg_temp.n('02'), pg_temp.n('0a'), 'A2'), (pg_temp.n('03'), pg_temp.n('0b'), 'B1');
insert into public.miembros (negocio_id, usuario_id, rol) values (pg_temp.n('0a'), pg_temp.u('a1'), 'dueno'), (pg_temp.n('0b'), pg_temp.u('b1'), 'dueno');
insert into public.terminales (negocio_id, sucursal_id, auth_user_id, nombre, revocado_en) values
  (pg_temp.n('0a'), pg_temp.n('01'), pg_temp.u('a3'), 'Ana', null), (pg_temp.n('0a'), pg_temp.n('02'), pg_temp.u('a4'), 'Luis', null),
  (pg_temp.n('0a'), pg_temp.n('01'), pg_temp.u('a5'), 'Vieja', now());
insert into public.dispositivos (id, negocio_id, sucursal_id, nombre, credencial_hash) values
  (pg_temp.n('d1'), pg_temp.n('0a'), pg_temp.n('01'), 'L', sha256('a')), (pg_temp.n('d3'), pg_temp.n('0b'), pg_temp.n('03'), 'L', sha256('b'));

create function pg_temp.reciben(p_lector text) returns text language sql as $$
  select string_agg(right(destino, 2) || case when es_vendedor then ' vendedor' else ' panel' end || coalesce(' ' || sucursal, ''), ', ' order by destino)
  from public.destinatarios_push(pg_temp.n(p_lector)) $$;

set local role authenticated;
select pg_temp.como(x), pg_temp.anotar(x) from unnest('{a1,a3,a4,a5,b1}'::text[]) x;
select throws_ok($$select public.guardar_suscripcion('https://malo.example/x', repeat('B', 87), repeat('a', 22))$$, '23514', null, 'solo servicios conocidos');
select throws_ok($$select public.guardar_suscripcion('https://malo.example/.push.apple.com/', repeat('B', 87), repeat('a', 22))$$, '23514', null, 'ni disfrazado en la ruta');
select throws_ok('select * from public.suscripciones_push', '42501', null, 'nadie lee los equipos');
select throws_ok($$select public.destinatarios_push(gen_random_uuid())$$, '42501', null, 'ni a quién se avisa');
reset role;

select is(pg_temp.reciben('d1'), 'a1 panel A1, a3 vendedor A1', 'el dueño y el vendedor de esa sucursal; no otra sucursal, uno quitado ni otro negocio');
select is(pg_temp.reciben('d3'), 'b1 panel', 'con una sola sucursal no la nombra');

delete from auth.sessions where id = pg_temp.n('a1');
select is(pg_temp.reciben('d1'), 'a3 vendedor A1', 'quien cerró su sesión ya no recibe');

-- El mismo equipo pasa a quien entra después.
select pg_temp.como('b1');
set local role authenticated;
select pg_temp.anotar('a3');
reset role;
select is(pg_temp.reciben('d1'), null, 'el equipo deja de ser del anterior');
select is((select count(*)::int from public.suscripciones_push where usuario_id = pg_temp.u('a1')), 0, 'se limpian las sesiones cerradas');

set local role authenticated;
select pg_temp.anotar('m' || i) from generate_series(10, 25) i;
reset role;
select is((select count(*)::int from public.suscripciones_push where usuario_id = pg_temp.u('b1')), 10, 'hasta 10 equipos por persona');

update public.negocios set estado = 'suspendido', estado_anterior = 'activo' where id = pg_temp.n('0b');
select is(pg_temp.reciben('d3'), null, 'un negocio desactivado no recibe');

select * from finish();
rollback;
