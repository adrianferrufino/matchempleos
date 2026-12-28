-- Zonas y habilidades. Son datos de la app, no de prueba: por eso van aquí y no en seed.sql.

create table public.zones (
  id text primary key,
  name text not null,
  state text not null check (state in ('DF', 'GO')),
  latitude double precision not null,
  longitude double precision not null,
  allows_jobs boolean not null,
  -- Barrios que la gente nombra en lugar de la zona. Sirven para buscarla.
  neighborhoods text not null default '',
  unique (name, state)
);

create table public.trades (
  id text primary key,
  name_pt text not null,
  name_es text not null,
  position smallint not null unique
);

create table public.skills (
  id text primary key,
  trade_id text not null references public.trades (id),
  name_pt text not null,
  name_es text not null,
  position smallint not null,
  unique (trade_id, position)
);

-- Kilómetros en línea recta desde cada zona hasta cada zona con empleos.
create view public.zone_distances with (security_invoker = true) as
select
  origin.id as from_zone,
  destination.id as to_zone,
  round(
    2 * 6371 * asin(sqrt(
      power(sin(radians(destination.latitude - origin.latitude) / 2), 2)
      + cos(radians(origin.latitude)) * cos(radians(destination.latitude))
        * power(sin(radians(destination.longitude - origin.longitude) / 2), 2)
    ))
  )::int as km
from public.zones as origin
cross join public.zones as destination
where destination.allows_jobs;

alter table public.zones enable row level security;
alter table public.trades enable row level security;
alter table public.skills enable row level security;

create policy "con sesión se leen las zonas" on public.zones for select to authenticated using (true);
create policy "con sesión se leen los rubros" on public.trades for select to authenticated using (true);
create policy "con sesión se leen las habilidades" on public.skills for select to authenticated using (true);

grant select on public.zones, public.trades, public.skills, public.zone_distances to authenticated;

-- Las 37 regiones administrativas del Distrito Federal, donde se publican empleos, y los 12 municipios del Entorno,
-- donde solo viven profesionales. El punto es el centro de la población, no el del mapa: el de Planaltina cae en la
-- ciudad y no en la zona rural. Se calculó con la población por sector del Censo 2022 (IBGE). Arapoanga, Água Quente,
-- 26 de Setembro y Ponte Alta se crearon después: sus límites son de OpenStreetMap (ODbL), al 28 de diciembre de 2026.
insert into public.zones (id, name, state, latitude, longitude, allows_jobs) values
  ('plano-piloto', 'Plano Piloto', 'DF', -15.7825, -47.8949, true),
  ('gama', 'Gama', 'DF', -16.0163, -48.0713, true),
  ('taguatinga', 'Taguatinga', 'DF', -15.8255, -48.0693, true),
  ('brazlandia', 'Brazlândia', 'DF', -15.6743, -48.1810, true),
  ('sobradinho', 'Sobradinho', 'DF', -15.6565, -47.7883, true),
  ('planaltina', 'Planaltina', 'DF', -15.6243, -47.6525, true),
  ('paranoa', 'Paranoá', 'DF', -15.7935, -47.7436, true),
  ('nucleo-bandeirante', 'Núcleo Bandeirante', 'DF', -15.8729, -47.9704, true),
  ('ceilandia', 'Ceilândia', 'DF', -15.8160, -48.1228, true),
  ('guara', 'Guará', 'DF', -15.8324, -47.9785, true),
  ('cruzeiro', 'Cruzeiro', 'DF', -15.7935, -47.9381, true),
  ('samambaia', 'Samambaia', 'DF', -15.8780, -48.0962, true),
  ('santa-maria', 'Santa Maria', 'DF', -16.0227, -48.0085, true),
  ('sao-sebastiao', 'São Sebastião', 'DF', -15.9108, -47.7671, true),
  ('recanto-das-emas', 'Recanto das Emas', 'DF', -15.9153, -48.0760, true),
  ('lago-sul', 'Lago Sul', 'DF', -15.8407, -47.8532, true),
  ('riacho-fundo', 'Riacho Fundo', 'DF', -15.8847, -48.0140, true),
  ('lago-norte', 'Lago Norte', 'DF', -15.7315, -47.8555, true),
  ('candangolandia', 'Candangolândia', 'DF', -15.8524, -47.9508, true),
  ('aguas-claras', 'Águas Claras', 'DF', -15.8372, -48.0262, true),
  ('riacho-fundo-ii', 'Riacho Fundo II', 'DF', -15.9114, -48.0435, true),
  ('sudoeste-octogonal', 'Sudoeste/Octogonal', 'DF', -15.7988, -47.9291, true),
  ('varjao', 'Varjão', 'DF', -15.7093, -47.8779, true),
  ('park-way', 'Park Way', 'DF', -15.8961, -47.9641, true),
  ('scia-estrutural', 'SCIA/Estrutural', 'DF', -15.7794, -47.9936, true),
  ('sobradinho-ii', 'Sobradinho II', 'DF', -15.6429, -47.8444, true),
  ('jardim-botanico', 'Jardim Botânico', 'DF', -15.8879, -47.7979, true),
  ('itapoa', 'Itapoã', 'DF', -15.7466, -47.7659, true),
  ('sia', 'SIA', 'DF', -15.7900, -47.9671, true),
  ('vicente-pires', 'Vicente Pires', 'DF', -15.8071, -48.0303, true),
  ('fercal', 'Fercal', 'DF', -15.5911, -47.8755, true),
  ('sol-nascente-por-do-sol', 'Sol Nascente/Pôr do Sol', 'DF', -15.8282, -48.1377, true),
  ('arniqueira', 'Arniqueira', 'DF', -15.8628, -48.0142, true),
  ('arapoanga', 'Arapoanga', 'DF', -15.6416, -47.6442, true),
  ('agua-quente', 'Água Quente', 'DF', -15.9423, -48.2317, true),
  ('26-de-setembro', '26 de Setembro', 'DF', -15.7649, -48.0286, true),
  ('ponte-alta', 'Ponte Alta', 'DF', -15.9657, -48.0539, true),
  ('alexania', 'Alexânia', 'GO', -16.0872, -48.5023, false),
  ('aguas-lindas-de-goias', 'Águas Lindas de Goiás', 'GO', -15.7455, -48.2824, false),
  ('cidade-ocidental', 'Cidade Ocidental', 'GO', -16.0962, -47.9201, false),
  ('cocalzinho-de-goias', 'Cocalzinho de Goiás', 'GO', -15.7392, -48.5666, false),
  ('cristalina', 'Cristalina', 'GO', -16.6150, -47.5774, false),
  ('formosa', 'Formosa', 'GO', -15.5119, -47.3167, false),
  ('luziania', 'Luziânia', 'GO', -16.2105, -47.9440, false),
  ('novo-gama', 'Novo Gama', 'GO', -16.0782, -48.0519, false),
  ('padre-bernardo', 'Padre Bernardo', 'GO', -15.3781, -48.2592, false),
  ('planaltina-go', 'Planaltina', 'GO', -15.4459, -47.6072, false),
  ('santo-antonio-do-descoberto', 'Santo Antônio do Descoberto', 'GO', -15.9567, -48.2765, false),
  ('valparaiso-de-goias', 'Valparaíso de Goiás', 'GO', -16.0707, -47.9905, false);

-- Fuentes: tabla de regiones administrativas del TJDFT (22 de enero de 2026) y distritos municipales del IBGE.
-- Areal está repartido entre dos regiones. "Brasília" va en Plano Piloto porque así lo llama mucha gente.
update public.zones
set neighborhoods = named.neighborhoods
from (values
  ('plano-piloto', 'Asa Sul, Asa Norte, Noroeste, Vila Planalto, Vila Telebrasília, Brasília'),
  ('taguatinga', 'Areal, M Norte'),
  ('nucleo-bandeirante', 'Vargem Bonita, Vila Cauhy, Metropolitana'),
  ('ceilandia', 'Guariroba, P Sul, P Norte, Setor O'),
  ('guara', 'Guará I, Guará II, Lúcio Costa'),
  ('planaltina', 'Vale do Amanhecer, Mestre D''Armas'),
  ('santa-maria', 'Polo JK'),
  ('sao-sebastiao', 'Morro da Cruz'),
  ('lago-norte', 'Taquari, Granja do Torto'),
  ('sudoeste-octogonal', 'Setor de Indústrias Gráficas (SIG)'),
  ('scia-estrutural', 'Cidade Estrutural'),
  ('jardim-botanico', 'Jardim Mangueiral, Tororó'),
  ('sia', 'Setor de Indústria e Abastecimento'),
  ('arniqueira', 'Areal'),
  ('alexania', 'Olhos D''Água'),
  ('cristalina', 'Campos Lindos'),
  ('formosa', 'Bezerra, Santa Rosa, Juscelino Kubitschek'),
  ('luziania', 'Jardim Ingá'),
  ('padre-bernardo', 'Monte Alto, Trajanópolis, Mariápolis, Taboquinha'),
  ('planaltina-go', 'Córrego Rico, São Gabriel de Goiás')
) as named (id, neighborhoods)
where zones.id = named.id;

insert into public.trades (id, name_pt, name_es, position) values
  ('limpeza', 'Limpeza', 'Limpieza', 1),
  ('eventos-e-gastronomia', 'Eventos e gastronomia', 'Eventos y gastronomía', 2),
  ('obras-e-reparos', 'Obras e reparos', 'Obras y reparaciones', 3);

-- Se nombra la tarea y no a la persona ("Pintura", no "Pintor"): la ley prohíbe pedir un sexo en las ofertas.
insert into public.skills (id, trade_id, name_pt, name_es, position) values
  ('limpeza-residencial', 'limpeza', 'Limpeza residencial', 'Limpieza de casas', 1),
  ('limpeza-de-escritorios-e-lojas', 'limpeza', 'Limpeza de escritórios e lojas', 'Limpieza de oficinas y comercios', 2),
  ('limpeza-pesada', 'limpeza', 'Limpeza pesada', 'Limpieza profunda', 3),
  ('limpeza-pos-obra', 'limpeza', 'Limpeza pós-obra', 'Limpieza final de obra', 4),
  ('limpeza-de-vidros', 'limpeza', 'Limpeza de vidros', 'Limpieza de vidrios', 5),
  ('higienizacao-de-estofados', 'limpeza', 'Higienização de estofados', 'Limpieza de tapizados', 6),
  ('lavar-roupa', 'limpeza', 'Lavar roupa', 'Lavar ropa', 7),
  ('passar-roupa', 'limpeza', 'Passar roupa', 'Planchar ropa', 8),
  ('organizacao-de-ambientes', 'limpeza', 'Organização de ambientes', 'Organización de espacios', 9),
  ('atendimento-de-mesas', 'eventos-e-gastronomia', 'Atendimento de mesas', 'Atención de mesas', 1),
  ('bar-e-drinques', 'eventos-e-gastronomia', 'Bar e drinques', 'Bar y cócteles', 2),
  ('preparo-de-cafes', 'eventos-e-gastronomia', 'Preparo de cafés', 'Preparación de café', 3),
  ('cozinha', 'eventos-e-gastronomia', 'Cozinha', 'Cocina', 4),
  ('ajuda-de-cozinha', 'eventos-e-gastronomia', 'Ajuda de cozinha', 'Ayuda de cocina', 5),
  ('churrasco', 'eventos-e-gastronomia', 'Churrasco', 'Parrilla', 6),
  ('preparo-de-pizzas', 'eventos-e-gastronomia', 'Preparo de pizzas', 'Preparación de pizzas', 7),
  ('confeitaria', 'eventos-e-gastronomia', 'Confeitaria', 'Repostería', 8),
  ('copa-e-lavagem-de-louca', 'eventos-e-gastronomia', 'Copa e lavagem de louça', 'Lavado de vajilla', 9),
  ('recepcao-de-eventos', 'eventos-e-gastronomia', 'Recepção de eventos', 'Recepción de eventos', 10),
  ('montagem-e-desmontagem-de-eventos', 'eventos-e-gastronomia', 'Montagem e desmontagem de eventos', 'Montaje y desmontaje de eventos', 11),
  ('decoracao-de-festas', 'eventos-e-gastronomia', 'Decoração de festas', 'Decoración de fiestas', 12),
  ('som-e-iluminacao', 'eventos-e-gastronomia', 'Som e iluminação', 'Sonido e iluminación', 13),
  ('caixa', 'eventos-e-gastronomia', 'Caixa', 'Caja', 14),
  ('ajudante-de-obra', 'obras-e-reparos', 'Ajudante de obra', 'Ayudante de obra', 1),
  ('alvenaria', 'obras-e-reparos', 'Alvenaria', 'Albañilería', 2),
  ('pintura', 'obras-e-reparos', 'Pintura', 'Pintura', 3),
  ('pisos-e-azulejos', 'obras-e-reparos', 'Pisos e azulejos', 'Pisos y azulejos', 4),
  ('gesso-e-drywall', 'obras-e-reparos', 'Gesso e drywall', 'Yeso y drywall', 5),
  ('hidraulica', 'obras-e-reparos', 'Hidráulica', 'Plomería', 6),
  ('eletrica', 'obras-e-reparos', 'Elétrica', 'Electricidad', 7),
  ('marcenaria', 'obras-e-reparos', 'Marcenaria', 'Carpintería', 8),
  ('montagem-de-moveis', 'obras-e-reparos', 'Montagem de móveis', 'Armado de muebles', 9),
  ('serralheria', 'obras-e-reparos', 'Serralheria', 'Herrería', 10),
  ('jardinagem', 'obras-e-reparos', 'Jardinagem', 'Jardinería', 11),
  ('pequenos-reparos', 'obras-e-reparos', 'Pequenos reparos', 'Pequeñas reparaciones', 12),
  ('carga-e-descarga', 'obras-e-reparos', 'Carga e descarga', 'Carga y descarga', 13);
