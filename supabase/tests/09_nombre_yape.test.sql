begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.u(text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.n(text) returns uuid language sql immutable as $$ select ('aaaaaaaa-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.guardado() returns text language sql security definer as $$ select nombre_yape from public.sucursales where id = pg_temp.n('a1') $$;
grant execute on function pg_temp.u(text), pg_temp.n(text), pg_temp.guardado() to authenticated, service_role;
grant usage on schema extensions to service_role;

-- a1: dueño de A. b1: dueño de B. e1: vendedor de A.
insert into auth.users (id, email) select pg_temp.u(x), x || '@example.com' from unnest('{a1,b1,e1}'::text[]) x;
insert into public.negocios (id, nombre) values (pg_temp.n('0a'), 'A'), (pg_temp.n('0b'), 'B');
insert into public.sucursales (id, negocio_id, nombre) values (pg_temp.n('a1'), pg_temp.n('0a'), 'A1');
insert into public.miembros (negocio_id, usuario_id, rol) values (pg_temp.n('0a'), pg_temp.u('a1'), 'dueno'), (pg_temp.n('0b'), pg_temp.u('b1'), 'dueno');
insert into public.terminales (negocio_id, sucursal_id, auth_user_id, nombre) values (pg_temp.n('0a'), pg_temp.n('a1'), pg_temp.u('e1'), 'Ana');

set local role service_role;
select throws_ok($$select public.guardar_nombre_yape(pg_temp.u('b1'), pg_temp.n('a1'), 'Otro')$$, '42501', null, 'otro dueño no lo cambia');
select throws_ok($$select public.guardar_nombre_yape(pg_temp.u('e1'), pg_temp.n('a1'), 'Otro')$$, '42501', null, 'ni el vendedor');
select throws_ok($$select public.guardar_nombre_yape(pg_temp.u('a1'), pg_temp.n('99'), 'Otro')$$, '42501', null, 'ni en una sucursal que no existe');
select lives_ok($$select public.guardar_nombre_yape(pg_temp.u('a1'), pg_temp.n('a1'), '  Persona Eje*  ')$$, 'el dueño sí');
select is(pg_temp.guardado(), 'Persona Eje*', 'sin espacios de más');
select throws_ok($$select public.guardar_nombre_yape(pg_temp.u('a1'), pg_temp.n('a1'), repeat('x', 81))$$, '23514', null, 'tiene un largo máximo');
reset role;

select set_config('request.jwt.claims', json_build_object('sub', pg_temp.u('e1'), 'role', 'authenticated')::text, true);
set local role authenticated;
select is(public.leer_caja() ->> 'nombreYape', 'Persona Eje*', 'el vendedor lo recibe');
select throws_ok($$select public.guardar_nombre_yape(pg_temp.u('a1'), pg_temp.n('a1'), 'X')$$, '42501', null, 'nadie lo llama desde el navegador');
select throws_ok($$update public.sucursales set nombre_yape = 'X'$$, '42501', null, 'ni lo escribe directo');
reset role;

set local role service_role;
select public.guardar_nombre_yape(pg_temp.u('a1'), pg_temp.n('a1'), '  ');
select is(pg_temp.guardado(), null, 'vacío lo quita');
reset role;

select * from finish();
rollback;
