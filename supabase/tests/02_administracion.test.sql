begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000f1', 'super@example.com'),
  ('00000000-0000-4000-8000-0000000000f2', 'super-inactivo@example.com'),
  ('00000000-0000-4000-8000-0000000000a1', 'dueno-a@example.com'),
  ('00000000-0000-4000-8000-0000000000b1', 'dueno-b@example.com');
insert into public.superadmins (usuario_id, activo) values
  ('00000000-0000-4000-8000-0000000000f1', true), ('00000000-0000-4000-8000-0000000000f2', false);
create function pg_temp.u(text) returns uuid language sql as $$ select ('00000000-0000-4000-8000-0000000000' || $1)::uuid $$;
grant execute on function pg_temp.u(text) to service_role;
create temp table ids (k text primary key, id uuid);
grant all on ids to service_role;
create function pg_temp.i(text) returns uuid language sql as $$ select id from ids where k = $1 $$;
grant execute on function pg_temp.i(text) to service_role;
grant usage on schema extensions to service_role;

set local role service_role;
insert into ids values
  ('A', public.crear_negocio(pg_temp.u('f1'), pg_temp.u('a1'), 'A', null, 'Principal')),
  ('B', public.crear_negocio(pg_temp.u('f1'), pg_temp.u('b1'), 'B', null, 'Principal'));
insert into ids select 'sA', id from public.sucursales where negocio_id = (select id from ids where k = 'A');
insert into ids select 'sB', id from public.sucursales where negocio_id = (select id from ids where k = 'B');

select throws_ok($$select public.crear_negocio(pg_temp.u('a1'), pg_temp.u('a1'), 'X', null, 'S')$$, '42501', null, 'un dueño no crea negocios');
select throws_ok($$select public.crear_negocio(pg_temp.u('f2'), pg_temp.u('a1'), 'X', null, 'S')$$, '42501', null, 'un superadmin inactivo no crea negocios');
select throws_ok($$select public.listar_negocios(pg_temp.u('a1'))$$, '42501', null, 'un dueño no lista negocios');
select ok(not (public.listar_negocios(pg_temp.u('f1'))::text ~* 'pagador|monto'), 'la lista no trae pagos');

select throws_ok($$select public.crear_negocio(pg_temp.u('f1'), pg_temp.u('a1'), '  a ', null, 'S')$$, '23505', null, 'no se repite el nombre de un negocio');
select throws_ok($$select public.crear_sucursal(pg_temp.u('a1'), pg_temp.i('A'), 'PRINCIPAL', null)$$, '23505', null, 'ni el de una sucursal en su negocio');
select lives_ok($$select public.crear_negocio(pg_temp.u('f1'), pg_temp.u('a1'), 'Otro', null, 'Principal')$$, 'otro negocio sí puede usar ese nombre de sucursal');

select throws_ok($$select public.crear_sucursal(pg_temp.u('a1'), pg_temp.i('B'), 'X', null)$$, '42501', null, 'A no crea sucursales en B');
select throws_ok($$select public.vincular_lector(pg_temp.u('a1'), pg_temp.i('sB'), 'X', sha256('x'))$$, '42501', null, 'A no vincula lectores en B');
select throws_ok($$select public.vincular_lector(pg_temp.u('a1'), gen_random_uuid(), 'X', sha256('x'))$$, '42501', null, 'ni en una sucursal inexistente');
insert into ids values ('d1', public.vincular_lector(pg_temp.u('a1'), pg_temp.i('sA'), 'Uno', sha256('1')));
insert into ids values ('d2', public.vincular_lector(pg_temp.u('a1'), pg_temp.i('sA'), 'Dos', sha256('2')));
select isnt((select revocado_en from public.dispositivos where id = pg_temp.i('d1')), null, 'el lector nuevo reemplaza al anterior');
select throws_ok($$select public.revocar_lector(pg_temp.u('b1'), pg_temp.i('d2'))$$, '42501', null, 'B no revoca lectores de A');
select lives_ok($$select public.revocar_lector(pg_temp.u('a1'), pg_temp.i('d2'))$$, 'A revoca el suyo');

insert into public.terminales (negocio_id, sucursal_id, nombre) values (pg_temp.i('A'), pg_temp.i('sA'), 'Caja');
insert into ids select 't', id from public.terminales where negocio_id = pg_temp.i('A');
select throws_ok($$select public.revocar_caja(pg_temp.u('b1'), pg_temp.i('t'))$$, '42501', null, 'B no revoca cajas de A');
select lives_ok($$select public.revocar_caja(pg_temp.u('a1'), pg_temp.i('t'))$$, 'A revoca la suya');

select throws_ok($$select public.autorizar_nueva_clave(pg_temp.u('a1'), pg_temp.i('A'), pg_temp.u('a1'))$$, '42501', null, 'un dueño no da contraseñas');
select throws_ok($$select public.autorizar_nueva_clave(pg_temp.u('f1'), pg_temp.i('A'), pg_temp.u('b1'))$$, '42501', null, 'el dueño debe ser de ese negocio');
select throws_ok($$select public.autorizar_nueva_clave(pg_temp.u('f1'), pg_temp.i('A'), pg_temp.u('f2'))$$, '42501', null, 'nunca la de otro superadmin');
select lives_ok($$select public.autorizar_nueva_clave(pg_temp.u('f1'), pg_temp.i('A'), pg_temp.u('a1'))$$, 'el superadmin sí');
reset role;

select is((select string_agg(accion, ',' order by id) from public.auditoria where negocio_id = pg_temp.i('A')),
  'crear_negocio,vincular_lector,vincular_lector,revocar_lector,revocar_caja,nueva_clave_temporal', 'todo queda en auditoría');
select ok(not has_table_privilege('service_role', 'public.auditoria', 'update,delete,truncate'), 'la auditoría no se altera');
select ok(not has_table_privilege('authenticated', 'public.superadmins', 'select'), 'nadie lee la lista de superadmins');
select ok(not has_table_privilege('service_role', 'public.superadmins', 'insert,update,delete'), 'el servidor no nombra superadmins');

select set_config('request.jwt.claims', json_build_object('sub', pg_temp.u('b1'), 'role', 'authenticated')::text, true);
set local role authenticated;
select is((select count(*) from public.auditoria), 1::bigint, 'B solo ve su auditoría');
reset role;

select * from finish();
rollback;
