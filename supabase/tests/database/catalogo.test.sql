begin;
select plan(8);

set local role authenticated;

select results_eq(
  'select state, allows_jobs, count(*)::int from public.zones group by 1, 2 order by 1',
  $$ values ('DF', true, 37), ('GO', false, 12) $$,
  'hay empleos en las 37 regiones del DF y en ninguno de los 12 municipios del Entorno'
);
select is_empty(
  $$ select id from public.zones
     where latitude not between -17 and -15 or longitude not between -49 and -47 $$,
  'todas las zonas están cerca de Brasília'
);
select results_eq(
  'select trade_id, count(*)::int from public.skills group by 1 order by 1',
  $$ values ('eventos-e-gastronomia', 14), ('limpeza', 9), ('obras-e-reparos', 13) $$,
  'cada rubro tiene sus habilidades'
);

-- Entre Plano Piloto y Ceilândia hay unos 25 km en línea recta.
select is(
  (select km from public.zone_distances where from_zone = 'plano-piloto' and to_zone = 'ceilandia'), 25,
  'calcula la distancia entre dos zonas'
);
select is(
  (select km from public.zone_distances where from_zone = 'gama' and to_zone = 'gama'), 0,
  'dentro de la misma zona la distancia es cero'
);
select is(
  (select count(*)::int from public.zone_distances where from_zone = 'luziania'), 37,
  'desde el Entorno solo se miden distancias hacia zonas con empleos'
);
select throws_ok(
  $$ update public.skills set name_pt = 'X' $$, '42501', null, 'nadie cambia el catálogo desde la app'
);

set local role anon;
select throws_ok('select * from public.skills', '42501', null, 'sin sesión no se lee el catálogo');

reset role;
select * from finish();
rollback;
