begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

select has_schema('privado');
select ok(not has_schema_privilege('anon', 'privado', 'usage'), 'anon no entra a privado');
select ok(not has_schema_privilege('authenticated', 'privado', 'usage'), 'authenticated no entra a privado');

create function pg_temp.tablas_sin_rls() returns setof text language sql as $$
  select c.relname::text
  from pg_class c
  where c.relnamespace = 'public'::regnamespace
    and c.relkind in ('r', 'p')
    and not c.relrowsecurity
$$;

select is_empty('select * from pg_temp.tablas_sin_rls()', 'toda tabla de public tiene RLS');

-- Objetos temporales: se deshacen con el rollback final.
create table public.prueba_permisos (id bigint generated always as identity);
create function public.prueba_funcion() returns int language sql as 'select 1';

select results_eq(
  'select * from pg_temp.tablas_sin_rls()',
  array['prueba_permisos'],
  'el control detecta una tabla sin RLS'
);
select ok(not has_table_privilege('anon', 'public.prueba_permisos', 'select,insert,update,delete'), 'anon no usa tablas nuevas');
select ok(not has_table_privilege('authenticated', 'public.prueba_permisos', 'select,insert,update,delete'), 'authenticated no usa tablas nuevas');
select ok(not has_sequence_privilege('authenticated', 'public.prueba_permisos_id_seq', 'usage,select,update'), 'authenticated no usa secuencias nuevas');
select ok(not has_function_privilege('anon', 'public.prueba_funcion()', 'execute'), 'anon no ejecuta funciones nuevas');
select ok(not has_function_privilege('authenticated', 'public.prueba_funcion()', 'execute'), 'authenticated no ejecuta funciones nuevas');

set local role authenticated;
select throws_ok('select * from public.prueba_permisos', '42501', null, 'una consulta real es rechazada');
reset role;

select * from finish();
rollback;
