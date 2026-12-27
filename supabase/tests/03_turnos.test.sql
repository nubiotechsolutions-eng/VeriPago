begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.u(text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.n(text) returns uuid language sql immutable as $$ select ('aaaaaaaa-0000-4000-8000-0000000000' || $1)::uuid $$;
grant execute on function pg_temp.u(text), pg_temp.n(text) to service_role, authenticated;
insert into auth.users (id, email) select pg_temp.u(x), x || '@example.com' from unnest('{a1,b1,a2,a3,a4,b3}'::text[]) x;
insert into public.negocios (id, nombre) values (pg_temp.n('0a'), 'A'), (pg_temp.n('0b'), 'B');
insert into public.sucursales (id, negocio_id, nombre) values
  (pg_temp.n('a1'), pg_temp.n('0a'), 'A1'), (pg_temp.n('a2'), pg_temp.n('0a'), 'A2'), (pg_temp.n('b1'), pg_temp.n('0b'), 'B1');
insert into public.miembros (id, negocio_id, usuario_id, rol) values
  (gen_random_uuid(), pg_temp.n('0a'), pg_temp.u('a1'), 'dueno'), (gen_random_uuid(), pg_temp.n('0b'), pg_temp.u('b1'), 'dueno'),
  (pg_temp.n('e1'), pg_temp.n('0a'), pg_temp.u('a2'), 'encargado');
insert into public.miembro_sucursales values (pg_temp.n('0a'), pg_temp.n('e1'), pg_temp.n('a2'));
insert into public.terminales (id, negocio_id, sucursal_id, auth_user_id, nombre, revocado_en) values
  (pg_temp.n('c1'), pg_temp.n('0a'), pg_temp.n('a1'), pg_temp.u('a3'), 'Caja A', null),
  (pg_temp.n('c2'), pg_temp.n('0a'), pg_temp.n('a1'), pg_temp.u('a4'), 'Vieja', now()),
  (pg_temp.n('c3'), pg_temp.n('0b'), pg_temp.n('b1'), pg_temp.u('b3'), 'Caja B', null);
insert into public.dispositivos (id, negocio_id, sucursal_id, nombre, credencial_hash) values
  (pg_temp.n('d1'), pg_temp.n('0a'), pg_temp.n('a1'), 'L', sha256('t1'));
insert into public.pagos (id, negocio_id, sucursal_id, dispositivo_id, evento_id, origen, pagador, monto_centimos, codigo) values
  (pg_temp.n('f1'), pg_temp.n('0a'), pg_temp.n('a1'), pg_temp.n('d1'), gen_random_uuid(), 'yape', 'José Núñ*', 2500, '007'),
  (pg_temp.n('f2'), pg_temp.n('0a'), pg_temp.n('a1'), pg_temp.n('d1'), gen_random_uuid(), 'yape', 'Ana Eje*', 1000, '111');

create function pg_temp.como(p text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(p), 'role', 'authenticated')::text, true) $$;
grant execute on function pg_temp.como(text) to authenticated;
grant usage on schema extensions to service_role;

-- Vendedores.
set local role service_role;
select throws_ok($$select public.crear_vendedor(pg_temp.u('b1'), pg_temp.n('a1'), 'X')$$, '42501', null, 'B no crea vendedores en A');
select throws_ok($$select public.crear_vendedor(pg_temp.u('a2'), pg_temp.n('a2'), 'X')$$, '42501', null, 'un encargado tampoco');
select public.crear_vendedor(pg_temp.u('a1'), pg_temp.n('a1'), 'Ana');
select public.crear_vendedor(pg_temp.u('a1'), pg_temp.n('a2'), 'Otra');
select throws_ok($$select public.crear_vendedor(pg_temp.u('a1'), pg_temp.n('a1'), ' ANA ')$$, '23505', null, 'no se repite el nombre');
reset role;
create function pg_temp.vendedor(text) returns uuid language sql security definer as $$ select id from public.vendedores where nombre = $1 $$;
create function pg_temp.turno() returns uuid language sql security definer as $$ select id from public.turnos where terminal_id = pg_temp.n('c1') order by abierto_en desc, cerrado_en desc nulls first limit 1 $$;
grant execute on function pg_temp.vendedor(text), pg_temp.turno() to authenticated, service_role;

-- Abrir.
select pg_temp.como('a1');
set local role authenticated;
select throws_ok('select public.abrir_turno(null, 0)', '42501', null, 'el dueño no abre turnos');
select is(public.leer_turno(), null, 'ni lee el de una caja');
select pg_temp.como('a4');
select throws_ok('select public.abrir_turno(null, 0)', '42501', null, 'una caja revocada tampoco');
select pg_temp.como('a3');
select throws_ok('select public.registrar_movimiento(gen_random_uuid(), ''venta'', 100, null)', '55000', null, 'sin turno no hay movimientos');
select throws_ok('select public.abrir_turno(null, 0)', '22023', null, 'si hay vendedores, se elige uno');
select throws_ok($$select public.abrir_turno(pg_temp.vendedor('Otra'), 0)$$, '22023', null, 'de su sucursal');
select throws_ok($$select public.abrir_turno(pg_temp.vendedor('Ana'), -1)$$, '23514', null, 'el fondo no es negativo');
select lives_ok($$select public.abrir_turno(pg_temp.vendedor('Ana'), 5000)$$, 'abre con S/ 50');
select throws_ok($$select public.abrir_turno(pg_temp.vendedor('Ana'), 0)$$, '23505', null, 'un solo turno abierto por caja');

-- Movimientos: 5000 + 10000 + 2000 - 1500 - 3000 = 12500. El anulado no cuenta.
select public.registrar_movimiento(pg_temp.n('10'), 'venta', 10000, '');
select public.registrar_movimiento(pg_temp.n('10'), 'venta', 10000, '');
select public.registrar_movimiento(pg_temp.n('11'), 'ingreso', 2000, 'sencillo');
select public.registrar_movimiento(pg_temp.n('12'), 'gasto', 1500, 'bolsas');
select public.registrar_movimiento(pg_temp.n('13'), 'retiro', 3000, 'para el dueño');
select public.registrar_movimiento(pg_temp.n('14'), 'venta', 77700, null);
select public.anular_movimiento(pg_temp.n('14'));
select throws_ok($$select public.registrar_movimiento(gen_random_uuid(), 'gasto', 100, ' ')$$, '23514', null, 'un gasto exige motivo');
select throws_ok($$select public.registrar_movimiento(gen_random_uuid(), 'venta', 0, null)$$, '23514', null, 'monto mayor que cero');
select is(public.validar_pago(gen_random_uuid(), 2500, '007') ->> 'estado', 'confirmado', 'valida un pago');
select is(public.leer_turno() #>> '{turno,digitalesCentimos}', '2500', 'el pago atendido entra al turno');
select is(jsonb_array_length(public.leer_turno() #> '{turno,movimientos}'), 5, 'reintentar no repite y lo anulado se ve');
select ok(not (public.leer_turno() -> 'turno')::text ~ 'esperado', 'lo esperado no se muestra antes de contar');

-- Otra caja no lo toca.
select pg_temp.como('b3');
select throws_ok('select public.cerrar_turno(pg_temp.turno(), 0, ''x'')', '42501', null, 'B no cierra el turno de A');
select lives_ok('select public.abrir_turno(null, 0)', 'sin vendedores, usa el nombre de la caja');
select public.anular_movimiento(pg_temp.n('10'));

-- Cerrar.
select pg_temp.como('a3');
select is(public.cerrar_turno(pg_temp.turno(), 12000, ' '),
  '{"cerrado": false, "esperadoCentimos": 12500, "contadoCentimos": 12000, "diferenciaCentimos": -500}'::jsonb,
  'con diferencia y sin observación no cierra; lo digital no suma al efectivo');
select is(public.cerrar_turno(pg_temp.turno(), 12400, 'Faltó un vuelto') -> 'cerrado', 'true'::jsonb, 'con observación cierra');
select is(public.cerrar_turno(pg_temp.turno(), 1, 'otra') -> 'contadoCentimos', '12400'::jsonb, 'repetir no cambia un turno cerrado');
select throws_ok('select public.registrar_movimiento(gen_random_uuid(), ''venta'', 100, null)', '55000', null, 'cerrado no recibe movimientos');
select is(public.validar_pago(gen_random_uuid(), 1000, '111') ->> 'estado', 'confirmado', 'y otro sin turno');
reset role;
select results_eq(
  $$select vendedor, primer_conteo_centimos, contado_centimos, diferencia_centimos, ventas_centimos, digitales_centimos from public.turnos where id = pg_temp.turno()$$,
  $$values ('Ana', 12000::bigint, 12400::bigint, -100::bigint, 10000::bigint, 2500::bigint)$$, 'conserva el primer conteo y las sumas');
select is((select turno_id from public.pagos where id = pg_temp.n('f2')), null, 'un pago atendido después no entra al turno cerrado');
select throws_ok($$update public.turnos set observacion = 'x' where id = pg_temp.turno()$$, '55000', null, 'ni la base modifica un turno cerrado');

-- El dueño cierra un turno abandonado, sin conteo y con motivo.
set local role service_role;
select throws_ok($$select public.cerrar_turno_sin_conteo(pg_temp.u('a1'), (select id from public.turnos where cerrado_en is null), 'x')$$, '42501', null, 'A no cierra turnos de B');
select throws_ok($$select public.cerrar_turno_sin_conteo(pg_temp.u('b1'), (select id from public.turnos where cerrado_en is null), null)$$, '23514', null, 'exige motivo');
select lives_ok($$select public.cerrar_turno_sin_conteo(pg_temp.u('b1'), (select id from public.turnos where cerrado_en is null), 'Se perdió el celular')$$, 'B cierra el suyo');
select throws_ok($$select public.quitar_vendedor(pg_temp.u('b1'), pg_temp.vendedor('Ana'))$$, '42501', null, 'B no quita vendedores de A');
select lives_ok($$select public.quitar_vendedor(pg_temp.u('a1'), pg_temp.vendedor('Ana'))$$, 'A sí');
reset role;

-- Quién ve qué: vendedores / turnos / movimientos.
create function pg_temp.ve(p text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p); perform set_config('role', 'authenticated', true);
  select (select count(*) from public.vendedores) || '/' || (select count(*) from public.turnos) || '/' || (select count(*) from public.movimientos_efectivo)
    || '/' || (public.buscar_pagos('-infinity', 'infinity') ->> 'cantidad') into v;
  perform set_config('role', 'postgres', true);
  return v;
end $$;
select is(pg_temp.ve(u), e, d) from (values
  ('a1', '2/1/5/2', 'el dueño A ve lo suyo'), ('b1', '0/1/0/0', 'el dueño B solo lo suyo'),
  ('a2', '0/0/0/0', 'el encargado de A2 no ve A1'), ('a3', '0/0/0/2', 'la caja no lee las tablas de turnos'),
  ('a4', '0/0/0/0', 'una caja revocada no ve nada')) x(u, e, d);

-- Historial.
select pg_temp.como('a1');
set local role authenticated;
select is(public.buscar_pagos('-infinity', 'infinity', p_busqueda => ' JOSE ') ->> 'totalCentimos', '2500', 'busca sin tildes ni mayúsculas');
select is(public.buscar_pagos('-infinity', 'infinity', p_busqueda => '%') ->> 'cantidad', '0', 'los comodines no son especiales');
select is(public.buscar_pagos('-infinity', 'infinity', p_busqueda => '111') ->> 'cantidad', '1', 'busca por código');
select is(public.buscar_pagos('-infinity', 'infinity', p_sucursal_id => pg_temp.n('a2')) ->> 'cantidad', '0', 'filtra por sucursal');
select is(public.buscar_pagos('-infinity', 'infinity') #>> '{porDia,0,totalCentimos}', '3500', 'suma por día');
select is(public.buscar_pagos('-infinity', now() - interval '1 day') ->> 'cantidad', '0', 'filtra por fecha');
select is(jsonb_array_length(public.buscar_pagos('-infinity', 'infinity', p_limite => 1, p_salto => 1) -> 'pagos'), 1, 'pagina');
reset role;

select * from finish();
rollback;
