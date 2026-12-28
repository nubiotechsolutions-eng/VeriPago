begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.u(text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.n(text) returns uuid language sql immutable as $$ select ('aaaaaaaa-0000-4000-8000-0000000000' || $1)::uuid $$;
create function pg_temp.como(p text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(p), 'role', 'authenticated')::text, true) $$;
grant execute on function pg_temp.u(text), pg_temp.n(text), pg_temp.como(text) to authenticated;

-- a1: dueño de A. a3 y a4: cajas de A1. a5: caja quitada. b3: caja de B.
insert into auth.users (id, email) select pg_temp.u(x), x || '@example.com' from unnest('{a1,a3,a4,a5,b3}'::text[]) x;
insert into public.negocios (id, nombre) values (pg_temp.n('0a'), 'A'), (pg_temp.n('0b'), 'B');
insert into public.sucursales (id, negocio_id, nombre) values (pg_temp.n('a1'), pg_temp.n('0a'), 'A1'), (pg_temp.n('b1'), pg_temp.n('0b'), 'B1');
insert into public.miembros (negocio_id, usuario_id, rol) values (pg_temp.n('0a'), pg_temp.u('a1'), 'dueno');
insert into public.terminales (id, negocio_id, sucursal_id, auth_user_id, nombre, revocado_en) values
  (pg_temp.n('c1'), pg_temp.n('0a'), pg_temp.n('a1'), pg_temp.u('a3'), 'Ana', null),
  (pg_temp.n('c2'), pg_temp.n('0a'), pg_temp.n('a1'), pg_temp.u('a4'), 'Luis', null),
  (pg_temp.n('c3'), pg_temp.n('0a'), pg_temp.n('a1'), pg_temp.u('a5'), 'Vieja', now()),
  (pg_temp.n('c4'), pg_temp.n('0b'), pg_temp.n('b1'), pg_temp.u('b3'), 'B', null);
insert into public.dispositivos (id, negocio_id, sucursal_id, nombre, credencial_hash, ultima_senal_en) values
  (pg_temp.n('d1'), pg_temp.n('0a'), pg_temp.n('a1'), 'L', sha256('a'), now()), (pg_temp.n('d2'), pg_temp.n('0b'), pg_temp.n('b1'), 'L', sha256('b'), now());
insert into public.pagos (negocio_id, sucursal_id, dispositivo_id, evento_id, origen, pagador, monto_centimos, codigo, recibido_en)
select pg_temp.n('0a'), pg_temp.n('a1'), pg_temp.n('d1'), gen_random_uuid(), 'yape', 'Persona*', m, c, now() - h
from (values (2500, '007', interval '1 minute'), (2500, '111', '1 minute'), (150, '222', '1 minute'), (150, '222', '2 minutes'),
  (900, '333', '3 hours'), (900, '444', '25 hours'), (700, '555', '1 minute')) v(m, c, h);

-- Sabe que llegó algo, y nada más.
select pg_temp.como('a3');
set local role authenticated;
select is((public.leer_caja() ->> 'ultimoPagoEn')::timestamptz, now() - interval '1 minute', 'el vendedor recibe la hora del último pago');
select is(public.leer_caja() -> 'pagos', '[]'::jsonb, 'sin ningún dato del pago');
select pg_temp.como('b3');
select is(public.leer_caja() ->> 'ultimoPagoEn', null, 'los de otro negocio no cuentan');
select pg_temp.como('a5');
select is(public.ultimo_pago_terminal(), null, 'un vendedor quitado no se entera');
reset role;

create function pg_temp.validar(p_quien text, p_monto bigint, p_codigo text, p_intento uuid default gen_random_uuid()) returns text language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.como(p_quien);
  perform set_config('role', 'authenticated', true);
  v := public.validar_pago(p_intento, p_monto, p_codigo);
  perform set_config('role', 'postgres', true);
  return concat_ws(' ', v ->> 'estado', v ->> 'atendidoPor');
end $$;

select is(pg_temp.validar('a3', 2500, '008'), 'no_llega', 'otro código no confirma');
select is(pg_temp.validar('a3', 2600, '007'), 'no_llega', 'otro monto tampoco');
select is(pg_temp.validar('b3', 2500, '007'), 'no_llega', 'una caja de otro negocio no lo encuentra');
select is(pg_temp.validar('a3', 2500, '007', pg_temp.n('01')), 'confirmado', 'monto y código correctos');
select is(pg_temp.validar('a3', 2500, '007', pg_temp.n('01')), 'confirmado', 'repetir el mismo intento da lo mismo');
select is(pg_temp.validar('a4', 2500, '007', pg_temp.n('01')), 'usado Ana', 'el intento de otra caja no sirve');
select is(pg_temp.validar('a3', 2500, '007'), 'usado Ana', 'la misma captura no sirve dos veces');
select is((select count(*)::int from public.pagos where estado = 'atendido' and atendido_por = pg_temp.n('c1')), 1, 'solo se gastó un pago');
select is(pg_temp.validar('a3', 150, '222'), 'confirmado', 'dos pagos iguales: el primero');
select is(pg_temp.validar('a4', 150, '222'), 'confirmado', 'y el segundo, para otra caja');
select is(pg_temp.validar('a4', 150, '222'), 'usado Luis', 'no hay un tercero');
select is(pg_temp.validar('a3', 900, '333'), 'antiguo', 'el de hace 3 horas no se confirma solo');
select is((select estado from public.pagos where codigo = '333'), 'recibido', 'ni queda atendido');
select is(pg_temp.validar('a3', 900, '444'), 'no_llega', 'el de ayer no aparece');

update public.pagos set estado = 'atendido', atendido_por_dueno = true where codigo = '555';
select is(pg_temp.validar('a3', 700, '555'), 'usado Administrador', 'lo que confirmó el administrador ya no se usa');

update public.dispositivos set ultimo_no_reconocido_en = now() where id = pg_temp.n('d1');
select is(pg_temp.validar('a4', 1, '000'), 'ilegible', 'avisa si llegó algo que no se pudo leer');
update public.dispositivos set ultima_senal_en = now() - interval '20 minutes' where id = pg_temp.n('d1');
select is(pg_temp.validar('a4', 1, '000'), 'sin_senal', 'sin señal no afirma que no llegó');
select is(pg_temp.validar('a4', 2500, '111'), 'confirmado', 'sin señal, lo que ya llegó sí se confirma');

-- Qué puede ver y hacer una caja.
select pg_temp.como('a3');
set local role authenticated;
select is((select array_agg(codigo order by codigo) from public.pagos), array['007', '222'], 'solo ve lo que ella confirmó');
select is(jsonb_array_length(public.leer_caja() -> 'pagos'), 2, 'su pantalla también');
select throws_ok($$update public.pagos set estado = 'atendido'$$, '42501', null, 'no marca pagos por su cuenta');
select throws_ok($$select public.validar_pago(gen_random_uuid(), 100, '12')$$, '22023', null, 'exige tres dígitos');
select throws_ok($$select public.validar_pago(gen_random_uuid(), 0, '123')$$, '22023', null, 'exige un monto');
select throws_ok($$select public.validar_pago(null, 100, '123')$$, '22023', null, 'exige el intento');
select pg_temp.como('a5');
select throws_ok($$select public.validar_pago(gen_random_uuid(), 2500, '007')$$, '42501', null, 'una caja quitada no valida');
select pg_temp.como('a1');
select throws_ok($$select public.validar_pago(gen_random_uuid(), 2500, '007')$$, '42501', null, 'el dueño no valida como caja');
select is((select count(*) from public.pagos), 7::bigint, 'el dueño sigue viendo todos');
reset role;
select ok(not has_function_privilege('anon', 'public.validar_pago(uuid, bigint, text)', 'execute'), 'un visitante no valida');

-- Adivinar: esperar el mismo pago no gasta intentos; probar códigos sí.
delete from interno.limites_solicitudes;
select count(pg_temp.validar('a4', 5, '999')) from generate_series(1, 30);
select is(pg_temp.validar('a4', 5, '999'), 'sin_senal', 'esperar el mismo pago no bloquea');
select count(pg_temp.validar('a4', 5, lpad(x::text, 3, '0'))) from generate_series(1, 14) x;
select is(pg_temp.validar('a4', 5, '500'), 'bloqueado', 'quince datos distintos sin acierto bloquean');
select is(pg_temp.validar('a3', 5, '500'), 'sin_senal', 'sin afectar a las demás cajas');

select * from finish();
rollback;
