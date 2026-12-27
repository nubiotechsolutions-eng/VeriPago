begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- Datos ficticios: negocio A con dos sucursales y negocio B con una.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'dueno-a@example.com'),
  ('00000000-0000-4000-8000-0000000000b1', 'dueno-b@example.com'),
  ('00000000-0000-4000-8000-0000000000a2', 'encargado-a1@example.com'),
  ('00000000-0000-4000-8000-0000000000a3', 'caja-a1@example.com'),
  ('00000000-0000-4000-8000-0000000000a4', 'caja-revocada@example.com'),
  ('00000000-0000-4000-8000-0000000000a5', 'dueno-inactivo@example.com'),
  ('00000000-0000-4000-8000-0000000000c1', 'sin-vincular@example.com');

insert into public.negocios (id, nombre) values
  ('aaaaaaaa-0000-4000-8000-000000000000', 'A'), ('bbbbbbbb-0000-4000-8000-000000000000', 'B');
insert into public.sucursales (id, negocio_id, nombre) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000000', 'A1'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000000', 'A2'),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000000', 'B1');
insert into public.miembros (id, negocio_id, usuario_id, rol, activo) values
  (gen_random_uuid(), 'aaaaaaaa-0000-4000-8000-000000000000', '00000000-0000-4000-8000-0000000000a1', 'dueno', true),
  (gen_random_uuid(), 'bbbbbbbb-0000-4000-8000-000000000000', '00000000-0000-4000-8000-0000000000b1', 'dueno', true),
  ('aaaaaaaa-0000-4000-8000-0000000000e1', 'aaaaaaaa-0000-4000-8000-000000000000', '00000000-0000-4000-8000-0000000000a2', 'encargado', true),
  (gen_random_uuid(), 'aaaaaaaa-0000-4000-8000-000000000000', '00000000-0000-4000-8000-0000000000a5', 'dueno', false);
insert into public.miembro_sucursales (negocio_id, miembro_id, sucursal_id) values
  ('aaaaaaaa-0000-4000-8000-000000000000', 'aaaaaaaa-0000-4000-8000-0000000000e1', 'aaaaaaaa-0000-4000-8000-000000000001');
insert into public.terminales (negocio_id, sucursal_id, auth_user_id, nombre, revocado_en) values
  ('aaaaaaaa-0000-4000-8000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a3', 'Caja', null),
  ('aaaaaaaa-0000-4000-8000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a4', 'Vieja', now()),
  ('bbbbbbbb-0000-4000-8000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000001', null, 'Caja B', null);
insert into public.dispositivos (id, negocio_id, sucursal_id, nombre, credencial_hash) values
  ('dddddddd-0000-4000-8000-0000000000a1', 'aaaaaaaa-0000-4000-8000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'LA1', sha256('a1')),
  ('dddddddd-0000-4000-8000-0000000000a2', 'aaaaaaaa-0000-4000-8000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000002', 'LA2', sha256('a2')),
  ('dddddddd-0000-4000-8000-0000000000b1', 'bbbbbbbb-0000-4000-8000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000001', 'LB1', sha256('b1'));
insert into public.pagos (negocio_id, sucursal_id, dispositivo_id, evento_id, origen, pagador, monto_centimos, recibido_en)
select d.negocio_id, d.sucursal_id, d.id, gen_random_uuid(), 'yape', 'Persona Eje*', 100, now()
from public.dispositivos d where d.id::text like 'dddddddd%'
union all
select d.negocio_id, d.sucursal_id, d.id, gen_random_uuid(), 'yape', 'Persona Eje*', 100, now() - interval '25 hours'
from public.dispositivos d where d.nombre = 'LA1';
insert into public.avisos_no_reconocidos (negocio_id, sucursal_id, dispositivo_id, evento_id, origen, titulo, texto)
select d.negocio_id, d.sucursal_id, d.id, gen_random_uuid(), 'yape', 't', 'x'
from public.dispositivos d where d.nombre in ('LA1', 'LB1');

create function pg_temp.como(p_usuario text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-4000-8000-0000000000' || p_usuario, 'role', 'authenticated')::text, true)
$$;
-- Devuelve "propias/ajenas al negocio A" para una consulta real con ese usuario.
create function pg_temp.ve(p_usuario text, p_tabla text) returns text language plpgsql as $$
declare v text; v_col text := case when p_tabla = 'negocios' then 'id' else 'negocio_id' end;
begin
  perform pg_temp.como(p_usuario);
  perform set_config('role', 'authenticated', true);
  execute format($f$select count(*) filter (where %1$I = 'aaaaaaaa-0000-4000-8000-000000000000')
    || '/' || count(*) filter (where %1$I <> 'aaaaaaaa-0000-4000-8000-000000000000') from public.%2$I$f$, v_col, p_tabla) into v;
  perform set_config('role', 'postgres', true);
  return v;
end $$;

select is(pg_temp.ve(u, t), e, format('%s en %s', d, t))
from (values
  ('a1', 'dueño A',         '{1/0,2/0,3/0,1/0,2/0,2/0,3/0,1/0}'::text[]),
  ('b1', 'dueño B',         '{0/1,0/1,0/1,0/0,0/1,0/1,0/1,0/1}'),
  ('a2', 'encargado A1',    '{0/0,0/0,0/0,0/0,0/0,0/0,2/0,0/0}'),
  ('a3', 'caja A1',         '{1/0,1/0,0/0,0/0,1/0,2/0,1/0,0/0}'),
  ('a4', 'caja revocada',   '{0/0,0/0,0/0,0/0,0/0,0/0,0/0,0/0}'),
  ('a5', 'dueño inactivo',  '{0/0,0/0,0/0,0/0,0/0,0/0,0/0,0/0}'),
  ('c1', 'sesión sin vincular', '{0/0,0/0,0/0,0/0,0/0,0/0,0/0,0/0}')
) q(u, d, esperados)
cross join lateral unnest(
  '{negocios,sucursales,miembros,miembro_sucursales,dispositivos,terminales,pagos,avisos_no_reconocidos}'::text[], esperados
) x(t, e);

-- Obliga a sumar a esta prueba toda tabla nueva de public.
select set_eq(
  $$select relname::text from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')$$,
  array['negocios', 'sucursales', 'miembros', 'miembro_sucursales', 'dispositivos', 'terminales', 'pagos', 'avisos_no_reconocidos', 'codigos_vinculacion', 'superadmins', 'auditoria', 'vendedores', 'turnos', 'movimientos_efectivo'],
  'todas las tablas están cubiertas'
);

-- Nadie escribe desde el navegador, y un visitante no lee nada.
select ok(
  not has_table_privilege('authenticated', c.oid, 'insert,update,delete,truncate')
  and not has_any_column_privilege('authenticated', c.oid, 'insert')
  and not has_table_privilege('anon', c.oid, 'select,insert,update,delete,truncate')
  and not has_any_column_privilege('anon', c.oid, 'select,insert,update'),
  'sin escritura ni acceso de visitante en ' || c.relname
) from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p');
select is(
  (select string_agg(c.relname || '.' || a.attname, ',') from pg_class c join pg_attribute a on a.attrelid = c.oid
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and a.attnum > 0 and not a.attisdropped
      and has_column_privilege('authenticated', c.oid, a.attnum, 'update')),
  'pagos.estado', 'desde el navegador solo se cambia el estado de un pago');
select ok(not has_any_column_privilege('authenticated', 'public.codigos_vinculacion', 'select'), 'nadie lee los códigos');
select ok(
  not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute'),
  'el navegador no ejecuta ' || p.proname
) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname not in ('leer_caja', 'leer_turno', 'abrir_turno', 'registrar_movimiento', 'anular_movimiento', 'cerrar_turno', 'buscar_pagos', 'negocios_desactivados');
select ok(not has_function_privilege('anon', p.oid, 'execute'), 'un visitante no ejecuta ' || p.proname)
from pg_proc p where p.pronamespace = 'public'::regnamespace;
select ok(not has_function_privilege('anon', 'public.leer_caja()', 'execute'), 'un visitante no lee la caja');

select pg_temp.como('a1');
set local role authenticated;
select throws_ok('select credencial_hash from public.dispositivos', '42501', null, 'ni el dueño lee el hash');
select throws_ok($$insert into public.pagos (negocio_id) values ('bbbbbbbb-0000-4000-8000-000000000000')$$, '42501', null, 'el dueño A no escribe en B');
reset role;

-- El servidor tampoco puede alterar pagos.
select ok(not has_table_privilege('service_role', 'public.pagos', 'update,delete,truncate'), 'un pago no se edita ni se borra');

-- Las claves compuestas impiden mezclar negocios.
select throws_ok(
  $$insert into public.pagos (negocio_id, sucursal_id, dispositivo_id, evento_id, origen, pagador, monto_centimos)
    values ('aaaaaaaa-0000-4000-8000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-0000000000b1', gen_random_uuid(), 'yape', 'x', 1)$$,
  '23503', null, 'no se mezcla un pago entre negocios');
select throws_ok(
  $$insert into public.miembro_sucursales values
    ('aaaaaaaa-0000-4000-8000-000000000000', 'aaaaaaaa-0000-4000-8000-0000000000e1', 'bbbbbbbb-0000-4000-8000-000000000001')$$,
  '23503', null, 'un encargado de A no recibe una sucursal de B');
select throws_ok(
  $$insert into public.dispositivos (negocio_id, sucursal_id, nombre, credencial_hash)
    values ('aaaaaaaa-0000-4000-8000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'otro', sha256('z'))$$,
  '23505', null, 'un solo lector vigente por sucursal');

-- Canales en vivo.
create function pg_temp.escucha(p_usuario text, p_sucursal text) returns boolean language plpgsql as $$
begin
  perform pg_temp.como(p_usuario);
  return interno.puede_escuchar('sucursal:' || p_sucursal || '-0000-4000-8000-000000000001');
end $$;
select is(pg_temp.escucha(u, s), e, format('%s escucha %s: %s', u, s, e)) from (values
  ('a1', 'aaaaaaaa', true), ('a1', 'bbbbbbbb', false),
  ('b1', 'aaaaaaaa', false), ('b1', 'bbbbbbbb', true),
  ('a2', 'aaaaaaaa', true), ('a2', 'bbbbbbbb', false),
  ('a3', 'aaaaaaaa', true), ('a3', 'bbbbbbbb', false),
  ('a4', 'aaaaaaaa', false), ('a5', 'aaaaaaaa', false), ('c1', 'aaaaaaaa', false)
) v(u, s, e);
select pg_temp.como('a2');
select ok(not interno.puede_escuchar('sucursal:aaaaaaaa-0000-4000-8000-000000000002'), 'el encargado no escucha otra sucursal');
select ok(not interno.puede_escuchar('otro-tema'), 'nadie escucha temas ajenos al formato');

-- Atender un pago.
create function pg_temp.atender(p_usuario text, p_lector text) returns bigint language plpgsql as $$
declare v bigint;
begin
  perform pg_temp.como(p_usuario);
  perform set_config('role', 'authenticated', true);
  update public.pagos set estado = 'atendido' where dispositivo_id = p_lector::uuid;
  get diagnostics v = row_count;
  perform set_config('role', 'postgres', true);
  return v;
end $$;
select is(pg_temp.atender('a3', 'dddddddd-0000-4000-8000-0000000000b1'), 0::bigint, 'la caja A no atiende pagos de B');
select is(pg_temp.atender('a3', 'dddddddd-0000-4000-8000-0000000000a2'), 0::bigint, 'ni de otra sucursal');
select is(pg_temp.atender('a4', 'dddddddd-0000-4000-8000-0000000000a1'), 0::bigint, 'una caja revocada no atiende');
select is(pg_temp.atender('a1', 'dddddddd-0000-4000-8000-0000000000a1'), 0::bigint, 'el dueño no atiende desde aquí');
select is(pg_temp.atender('a3', 'dddddddd-0000-4000-8000-0000000000a1'), 1::bigint, 'la caja atiende el de hoy, no el de ayer');
select is(pg_temp.atender('a3', 'dddddddd-0000-4000-8000-0000000000a1'), 0::bigint, 'no se atiende dos veces');
select is((select t.nombre from public.pagos p join public.terminales t on t.id = p.atendido_por
  where p.dispositivo_id = 'dddddddd-0000-4000-8000-0000000000a1'), 'Caja', 'queda anotado quién lo atendió');
select pg_temp.como('a3');
set local role authenticated;
select throws_ok($$update public.pagos set monto_centimos = 1$$, '42501', null, 'la caja no cambia el monto');
select throws_ok($$update public.pagos set atendido_por = null$$, '42501', null, 'la caja no cambia quién atendió');
select is(jsonb_array_length(public.leer_caja() -> 'pagos'), 1, 'la caja lee solo los pagos de hoy');
reset role;
select pg_temp.como('a4');
set local role authenticated;
select is(public.leer_caja(), null, 'una caja revocada no lee nada');
reset role;

select * from finish();
rollback;
