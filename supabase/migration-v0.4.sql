-- NaviUrban v0.4: metadados de origem e referências pesquisadas.
-- Executar UMA vez no SQL Editor depois de setup.sql da versão anterior.
-- Não exclui usuários, pontos, horários, linhas nem altera autenticação ou políticas RLS.
begin;
alter table public.bus_stops add column if not exists description text;
alter table public.bus_stops add column if not exists verification_status text;
alter table public.bus_stops add column if not exists source_url text;
alter table public.bus_stops add column if not exists coordinate_source text;

insert into public.bus_stops (id,name,latitude,longitude,is_demo,verification_status,description,source_url,coordinate_source)
values
('osm-way-591919158','Rodoviária de Ijuí',-28.37771,-53.89536,false,'regional',
 'RS-155, km 1, bairro Modelo. Terminal intermunicipal e interestadual, próximo ao Parque da Travessa Modelo. O marcador representa a edificação, não a plataforma de embarque.',
 'https://rodoviariadeijui.com.br/','https://www.openstreetmap.org/way/591919158'),
('projeto-av-nacoes-02','Av. das Nações — abrigo n.º 2',-28.3895167,-53.9422917,false,'planned',
 'Rua do Comércio, perto da esquina com a Rua Rubem Mendes, trecho até a Rua Guilherme Timm. Local indicado no projeto municipal; confirme em campo se o abrigo está instalado e em uso.',
 'https://ijui.rs.gov.br/public/admin/globalarq/licitacao/arquivo/1e88f0f7939695a63f3393b4be160c54.pdf',null)
on conflict (id) do nothing;
commit;
-- Registros is_demo=true permanecem no banco, mas o frontend não os exibe.
-- verification_status: verified (checado em campo); osm (cartográfico);
-- planned (projeto, confirmar); regional (rodoviário/regional);
-- null (registro do banco sem status explícito).
-- O frontend também consulta os pontos colaborativos OSM em tempo de execução.
-- Para gravar pontos OSM confirmados no Supabase, use o ID estável osm-node-123 etc.
