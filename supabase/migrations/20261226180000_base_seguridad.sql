-- Base de seguridad: nada queda accesible sin un permiso escrito a propósito.

-- Esquema interno. No está en "api.schemas", así que la API no lo publica.
create schema privado;
comment on schema privado is 'Interno. No se expone por la API.';
revoke all on schema privado from public, anon, authenticated;

-- Las tablas, secuencias y funciones nuevas de public nacen sin permisos.
-- Cada migración debe conceder solo lo necesario y crear sus políticas RLS.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated;

-- PostgreSQL permite a todos ejecutar funciones nuevas. Se retira en general.
alter default privileges for role postgres
  revoke execute on functions from public;
