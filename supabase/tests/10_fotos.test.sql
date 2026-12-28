begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.u(text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.n(text) returns uuid language sql immutable as $$ select ('aaaaaaaa-0000-4000-8000-0000000000' || $1)::uuid $$;
grant execute on function pg_temp.u(text), pg_temp.n(text) to authenticated, service_role;
grant usage on schema extensions to service_role;

insert into auth.users (id, email) values (pg_temp.u('a1'), 'a1@example.com');
insert into public.negocios (id, nombre) values (pg_temp.n('0a'), 'A');
insert into public.sucursales (id, negocio_id, nombre) values (pg_temp.n('a1'), pg_temp.n('0a'), 'A1');
insert into public.miembros (negocio_id, usuario_id, rol) values (pg_temp.n('0a'), pg_temp.u('a1'), 'dueno');
insert into public.dispositivos (id, negocio_id, sucursal_id, nombre, credencial_hash) values (pg_temp.n('d1'), pg_temp.n('0a'), pg_temp.n('a1'), 'L', sha256('a'));

select is((select public from storage.buckets where id = 'comprobantes'), false, 'el depósito es privado');

set local role service_role;
select public.guardar_pago(pg_temp.n('d1'), gen_random_uuid(), 'yape', 'Persona*', 100, c, null) from unnest('{001,002,003}'::text[]) c;
select lives_ok($$update public.pagos set foto_en = now() where codigo = '001'$$, 'el servidor anota la foto');
update public.pagos set foto_en = now() - interval '91 days' where codigo = '002';
reset role;

select set_config('request.jwt.claims', json_build_object('sub', pg_temp.u('a1'), 'role', 'authenticated')::text, true);
set local role authenticated;
select throws_ok($$update public.pagos set foto_en = now()$$, '42501', null, 'desde el navegador no se anota');
select is(
  (select jsonb_object_agg(p ->> 'codigo', p -> 'conFoto') from jsonb_array_elements(public.buscar_pagos(now() - interval '1 day', now() + interval '1 day') -> 'pagos') p),
  '{"001": true, "002": false, "003": false}', 'solo figura la que sigue guardada');
reset role;

select * from finish();
rollback;
