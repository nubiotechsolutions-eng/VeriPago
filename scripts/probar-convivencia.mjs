// Aplica todas las migraciones sobre una réplica mínima del prototipo, dentro
// de una transacción de la base LOCAL que siempre se deshace. Comprueba que el
// prototipo no cambia y que lo nuevo nace cerrado con los permisos de la nube.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const DIR = "supabase/migrations";
const migraciones = readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort()
  .map((f) => readFileSync(`${DIR}/${f}`, "utf8")).join("\n");

const huella = `
  select md5(string_agg(x, '|' order by x)) from (
    select pg_get_functiondef(oid) || coalesce(proacl::text, '') x from pg_proc
      where pronamespace = 'public'::regnamespace and proname in ('recibir_aviso', 'latido', 'ver_caja')
    union all select nspname || nspacl::text from pg_namespace where nspname = 'privado'
    union all select relname || coalesce(relacl::text, '') || relrowsecurity from pg_class where relnamespace = 'privado'::regnamespace
    union all select 'filas' || count(*) from privado.pagos
  ) t`;

const sql = `
begin;
set local client_min_messages = warning;
drop schema interno cascade;
do $$ declare o record; begin
  for o in select oid::regclass n from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' loop
    execute 'drop table ' || o.n || ' cascade'; end loop;
  for o in select oid::regprocedure n from pg_proc where pronamespace = 'public'::regnamespace loop
    execute 'drop function ' || o.n; end loop;
end $$;
drop policy if exists veripago_escucha_sucursal on realtime.messages;
-- Storage no deja borrar depósitos con SQL: se aparta para que la migración lo cree.
update storage.buckets set id = 'apartado', name = 'apartado' where id = 'comprobantes';

-- Permisos automáticos con los que nace un proyecto en la nube.
alter default privileges for role postgres grant execute on functions to public;
alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on functions to anon, authenticated, service_role;

create schema privado; grant usage on schema privado to anon;
create table privado.negocios (id int primary key);
create table privado.pagos (id int primary key);
create table privado.avisos_no_leidos (id int primary key);
insert into privado.pagos values (1);
create function public.recibir_aviso(text) returns text language sql security definer as 'select $1';
create function public.latido() returns int language sql security definer as 'select 1';
create function public.ver_caja(p_codigo text) returns text language sql security definer as 'select p_codigo';
create temp table huella as ${huella};

${migraciones}

select case when (${huella}) = (select md5 from huella) then 'ok' else 'FALLA' end || ': prototipo intacto';
select case when has_function_privilege('anon', 'public.ver_caja(text)', 'execute') then 'ok' else 'FALLA' end || ': la caja del prototipo sigue abriendo';
select case when count(*) = 0 then 'ok' else 'FALLA' end || ': tablas nuevas cerradas' from pg_class c
  where relnamespace = 'public'::regnamespace and relkind = 'r' and (not relrowsecurity
    or has_table_privilege('anon', c.oid, 'select,insert,update,delete')
    or has_table_privilege('authenticated', c.oid, 'insert,update,delete')
    or (relname = 'pagos' and has_table_privilege('service_role', c.oid, 'update,delete')));
select case when count(*) = 0 then 'ok' else 'FALLA' end || ': funciones nuevas cerradas' from pg_proc p
  where pronamespace = 'public'::regnamespace and proname not in ('recibir_aviso', 'latido', 'ver_caja')
    and (has_function_privilege('anon', p.oid, 'execute') or (proname not in ('leer_caja', 'leer_turno', 'abrir_turno', 'registrar_movimiento', 'anular_movimiento', 'cerrar_turno', 'buscar_pagos', 'negocios_desactivados', 'validar_pago', 'ultimo_pago_terminal', 'guardar_suscripcion') and has_function_privilege('authenticated', p.oid, 'execute')));
rollback;`;

const salida = execFileSync(
  "docker",
  ["exec", "-i", "supabase_db_veripago", "psql", "-U", "postgres", "-qAt", "-v", "ON_ERROR_STOP=1"],
  { input: sql, encoding: "utf8", stdio: ["pipe", "pipe", "inherit"] },
);
const lineas = salida.split(/\r?\n/).filter((l) => /^(ok|FALLA): /.test(l));
console.log(lineas.join("\n"));
if (lineas.length !== 4 || lineas.some((l) => l.startsWith("FALLA"))) process.exit(1);
