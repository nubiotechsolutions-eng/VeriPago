-- Solo datos ficticios para desarrollo local. Nunca nombres ni pagos reales.
insert into public.negocios (id, nombre, rubro) values
  ('a0000000-0000-4000-8000-000000000001', 'Bodega de Prueba', 'bodega');
insert into public.sucursales (id, negocio_id, nombre) values
  ('a0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000001', 'Principal');
