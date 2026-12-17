"""Transcrição de referência do PDF enviado pelo grupo. Não são dados operacionais atuais."""
import json, csv
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
stops=[]; lines=[]; links=[]; times=[]
prefix='hist-'
def stop(k,name,desc,lat=None,lon=None,source=None,coord=None):
    id='osm-way-591919158' if k=='rod' else prefix+k
    stops.append(dict(id=id,name=name,description=desc,latitude=lat,longitude=lon,is_demo=False,verification_status='approximate' if lat is not None else 'unlocated',source_url=source,coordinate_source=coord))
    return id
def sid(k):return 'osm-way-591919158' if k=='rod' else prefix+k
censo='https://www.teraserv.com.br/ferramentas/coordenadas-de-bairros/rs/ijui'
cad='https://www.educacao.rs.gov.br/dados/estatisticas_cad_mun_2014.pdf#page=180'
cam='https://www.camaraijui.rs.gov.br/indicacao/detalhe/13637/retomar-os-estudos-e-projetos-para-ampliar-os-abrigos-dos-pontos-de-embarque-e-desembarque-de-passageiros-do-transporte-coletivo-urbano/'
stop('alv','Alvorada (ALV)','Referência do bairro Alvorada, região da Rua Euclides da Cunha. As tabelas alternam Campo e Freitas; o abrigo exato não foi identificado.',-28.3690,-53.9368,'https://guiacep.com/alvorada/ijui/rs',censo)
stop('modelo','Bairro Modelo','Área residencial próxima à Rodoviária e ao Parque da Travessa Modelo; referência de bairro, não um abrigo confirmado.',-28.37637,-53.89438,'https://mapcarta.com/pt/N5312991686','https://www.openstreetmap.org/node/5312991686')
stop('brad','Parada do Bradesco (BRAD)','Rua Floriano Peixoto, em frente ao banco, no Centro. Coordenada do banco: embarque/lado da rua a conferir.',-28.387654,-53.914794,cam,'https://buscacomercio.com/cidades/ijui/bancos/bradesco/')
stop('maluq','Parada da Maluquinha (MALUQ)','Rua Ernesto Alves, nas imediações da antiga loja A Maluquinha, esquina com Benjamin Constant. Coordenada aproximada da via; confirme o abrigo.',-28.39014,-53.91580,cam,'https://cepeddd.com/rs/ijui/bairros/centro/ruas/rua-ernesto-alves')
stop('hci','Hospital de Caridade de Ijuí (HCI)','Av. David José Martins, 152, Centro, perto do Sesc. Marcador da edificação, não da parada.',-28.39384,-53.9101,'https://mapcarta.com/pt/N2044331920','https://www.openstreetmap.org/node/2044331920')
stop('havan','Havan','Loja na BR-285, bairro Sol Nascente, próxima à Av. David José Martins. Horários específicos marcados HAVAN na tabela.',-28.3928724,-53.8962527,'https://www.camaraijui.rs.gov.br/sessao/detalhe/2866/ordinaria/','https://www.locaisdobrasil.com.br/encontre/loja-de-departamento/ijui-rs/havan-ijui-tudo-num-so-lugar/68c00aa23301a8220333a027')
stop('lamb','Bairro Lambari (LAMB)','Referência do bairro, próximo a Jardim e Novo Leste. Não confundir com as variantes Elegê, Havan e Rodoviária.',-28.38116,-53.8863,'https://mapcarta.com/N5312991673','https://www.openstreetmap.org/node/5312991673')
stop('cotri','Cotrijuí','Possível referência à unidade na Rua das Chácaras, 1513, Lulu Ilgenfritz, perto do supermercado Cotrijuí. Há outras unidades; confirmar se esta é a parada da tabela.',-28.3997554,-53.9275054,'https://www.locaisdobrasil.com.br/encontre/agricultura-e-pecuaria/ijui-rs/cotrijui-cooperativa-agropecuaria-industrial/68c007c53301a82203339f71','https://www.locaisdobrasil.com.br/encontre/agricultura-e-pecuaria/ijui-rs/cotrijui-cooperativa-agropecuaria-industrial/68c007c53301a82203339f71')
stop('elege','Elegê (atual referência Lactalis)','Antiga fábrica de laticínios, hoje Lactalis, Rua Herman Wasserman, 606, bairro Lambari. Coordenada aproximada da rua, não da fábrica.',-28.3806513,-53.8814331,'https://radioprogresso.com.br/lactalis-de-ijui-promove-sabado-de-recrutamento-com-diversas-oportunidades-de-emprego/','https://cepeddd.com/rs/ijui/bairros/lambari/ruas/rua-herman-wassermann')
stop('rod','Rodoviária de Ijuí','RS-155, km 1, bairro Modelo. Referência ao terminal; plataforma/lado da via a confirmar.',-28.37771,-53.89536,'https://www.rodoviariadeijui.com.br/','https://www.openstreetmap.org/way/591919158')
stop('jardim','Bairro Jardim','Área residencial do bairro Jardim, com acesso pela RS-155 e BR-285. Referência regional; lado da via a conferir.',-28.383431,-53.892102,'https://guiacep.com/jardim/ijui/rs','https://guiacep.com/jardim/ijui/rs')
stop('get','Bairro Getúlio Vargas','Referência de bairro, região da Av. São Luiz e Av. Padre Antonio Cuber; não identifica a posição do abrigo.',-28.376,-53.938,censo,censo)
stop('get2','Getúlio Vargas 2 (GET. V. 2)','Referência específica do horário, distinta de Getúlio Vargas. Local do embarque ainda a identificar.',source='https://banricard.com.br/bdr/link/midias/34597_Alimenta%C3%A7%C3%A3o%20-%20Cidades%20de%20G%20at%C3%A9%20O%20%28Out24%29.pdf#page=63')
stop('minha','Condomínio Minha Casa','Rua Cassiano Ricardo, 900, Boa Vista. Marcador aproximado do trecho da rua no bairro, não do portão.',-28.3711485,-53.925717,'https://www.solutudo.com.br/empresas/rs/ijui/condominios-edificios/condominio-residencial-minha-casa-16542256','https://cepeddd.com/rs/ijui/bairros/boa-vista')
stop('indep','Independência (INDEP)','Referência do bairro Independência. O documento menciona a sede do bairro; sua posição exata ainda é desconhecida.',-28.4097,-53.91971,'https://mapcarta.com/pt/N5312991661','https://www.openstreetmap.org/node/5312991661')
stop('quartel','Quartel — 27º GAC','Referência geral na zona do bairro Penha, junto à Rua Marechal Mallet. Não representa um ponto de embarque identificado.',-28.402706,-53.915558,'https://treinamento.comprasnet.gov.br/ajuda/fornecedores/m_uasgs.asp?codmun=87050','https://www.ijui.rs.gov.br/public/admin/globalarq/licitacao/arquivo/971e9ae9bdcab9a5962530ee3b6f5235.pdf#page=32')
stop('csu','Centro Social Urbano (CSU)','CRAS/CSU na Rua Carolino Raimundo, 40, Industrial. Coordenada aproximada da escola vizinha (nº 74); confirme o abrigo.',-28.38074,-53.93373,'https://www.ijui.rs.gov.br/pagina/39/enderecos',cad)
stop('tneves','Bairro Tancredo Neves (T. NEVES)','Referência de bairro próximo à Rua 13 de Maio e à Escola Centenário; não identifica o abrigo.',-28.3720016,-53.9124428,'https://cepeddd.com/rs/ijui/bairros/tancredo-neves','https://cepeddd.com/rs/ijui/bairros/tancredo-neves')
stop('colmeia','Condomínio Residencial Colméia','Rua José Amor de Amorim, 253, Tancredo Neves, próximo à creche Raios de Sol. Coordenada representativa da rua.',-28.36708,-53.91465,'https://www.ijuiimoveis.com/imovel/venda-apartamento-02-dorm-em-ijui/condominio-residencial-colmeia/8805','https://painelcep.com/rs/ijui/bairro-tancredo-neves/rua-jose-amor-de-amorim')
stop('julio','Condomínio Júlio Taube','Rua Cassiano Ricardo, 276, região do Tancredo Neves; referência aproximada do trecho, não do portão.',-28.371008425,-53.916533325,'https://sulista.cc/ijui/cultura/','https://cepeddd.com/rs/ijui/bairros/tancredo-neves')
stop('unimed','Hospital Unimed','Rua Pedro Hammarstron, 287, próximo ao Hospital Bom Pastor. Referência do hospital.',-28.39588,-53.90032,'https://mapcarta.com/pt/W799547460','https://www.openstreetmap.org/way/799547460')
stop('msol','Morada do Sol (M. SOL)','Referência do bairro Morada do Sol, citado como variante em algumas viagens; não há hora própria na coluna.',-28.38679,-53.93994,'https://mapcarta.com/N5312991671','https://www.openstreetmap.org/node/5312991671')
stop('apae','APAE — Recanto da Esperança','Rua São Francisco, 169, bairro Lulu Ilgenfritz. Referência da escola; a tabela indica passagem, sem hora própria.',-28.39199011,-53.92770552,'https://ijui.rs.gov.br/public/admin/globalarq/cria/sub-pagina-doc/aac86e4e2ea0aee60dd57df03c2da636.pdf#page=2','https://www.educacao.rs.gov.br/dados/estatisticas_cad_par_2016.pdf#page=34')
stop('praca','Praça dos Imigrantes','Nas imediações da Av. Getúlio Vargas, junto ao Monumento O Pioneiro. Via indicada no itinerário, sem horário próprio.',-28.38876,-53.90189,'https://mapcarta.com/pt/N4628843720','https://www.openstreetmap.org/node/4628843720')
stop('trevo','Trevo Lambari','Rótula BR-285 / RS-155, referência viária no itinerário; não indica o local seguro de embarque.',-28.384722,-53.887617,'https://www.ijui.rs.gov.br/public/admin/globalarq/licitacao/arquivo/971e9ae9bdcab9a5962530ee3b6f5235.pdf#page=32','https://www.ijui.rs.gov.br/public/admin/globalarq/licitacao/arquivo/971e9ae9bdcab9a5962530ee3b6f5235.pdf#page=32')
stop('gloria','Bairro Glória','Referência do bairro citada na partida da linha; sem horário próprio inequívoco.',-28.375,-53.907,censo,censo)
stop('herval','Bairro Herval','Bairro citado na partida da linha Herval/Jardim; sem horário próprio inequívoco.',-28.376,-53.930,censo,censo)
stop('13maio','Rua 13 de Maio','Via indicada na saída e no retorno; o local preciso referido às 06:55 não consta da tabela.')
stop('tialuc','Tia Lucinda / Boa Forma','Referência dada no primeiro horário da linha Lambari/Cotrijuí. Não foi possível determinar um único ponto entre os nomes.',source='https://www.locaisdobrasil.com.br/encontre/padarias/ijui-rs/tia-lucinda/68c986f67c66fa6837afc2bf')
stop('campo','Campo (Alvorada)','Variante indicada na tabela Modelo/Alvorada; campo e parada exatos por confirmar.')
stop('freitas','Freitas (Alvorada)','Variante indicada na tabela Modelo/Alvorada; referência exata por confirmar.')
stop('fidene','FIDENE','Variante do itinerário Modelo/Alvorada. Campus ou trecho não especificado na tabela.')
stop('saojose','Bairro São José','Via mencionada na tabela Modelo/Alvorada. Marcador do bairro, sem ponto nem horário próprios.',-28.379,-53.922,censo,censo)
stop('conjhab','Conjunto Habitacional (Conj. Hab.)','Variante indicada na linha Lambari/Cotrijuí; conjunto exato não identificado.')
stop('mtu','MTU — Medianeira Transportes Urbanos','Referência da empresa no trajeto. Não há horário próprio de embarque.')
stop('schirman','Schirman','Referência no trajeto, sem horário próprio; local a confirmar.')
stop('bona','Mercado Bona Gente','Referência de retorno na linha Lambari/Cotrijuí, sem horário próprio.')
stop('dinapolis','Dinápolis','Referência de variante do itinerário Lambari/Cotrijuí, sem horário próprio.')
stop('chapesmil','Chapesmil','Referência da viagem de 06:40 da linha Herval/Jardim, sem horário próprio.')
stop('saogeraldo','Bairro São Geraldo','Bairro no nome da linha São Geraldo/Progresso, sem ponto de parada ou horário específico na tabela.',-28.388,-53.929,censo,censo)
stop('progresso','Bairro Progresso','Bairro no nome da linha São Geraldo/Progresso, sem ponto de parada ou horário específico na tabela.',-28.401,-53.911,censo,censo)
stop('fiat','Fiat — troca de turno','Possível referência à concessionária Fiat da Av. David José Martins, 1356, Hammarstron. Troca de turno; não indica embarque regular.',source='https://www.guaracar.com.br/fiat-ijui')
stop('jost','Jost — troca de turno','Local de troca indicado na linha Modelo/Alvorada. Referência exata ainda não identificada; não é horário regular.')
stop('moinho','Parada da Bento Gonçalves — Moinho Ijuí','Referência de troca de turno da linha Glória/Cotrijuí, próxima do Moinho Ijuí na esquina Bento Gonçalves/Ernesto Alves. Coordenada aproximada da Rua Bento Gonçalves.',-28.38910,-53.92076,'https://clicjm.com/wp-content/uploads/2025/08/ClassiMais-Quarta-feira-27-08-2025.pdf#page=1','https://painelcep.com/rs/ijui/centro/rua-bento-goncalves')
stop('posto','Posto Lambari','Estação de abastecimento, Rua Hermann Wassermann, 750, Lambari; referência no itinerário. A localização de embarque não foi identificada.',source='https://grupolambari.com.br/institucional/')
# As duas tabelas de cada página são turnos da mesma linha, não dez linhas diferentes.
def line(k,code,name,color,page,note,by_stop,via=()):
    lid=prefix+k
    lines.append(dict(id=lid,code=code,name=name,color=color,is_demo=False,is_historical=True,schedule_note=f'PDF, página {page}. {note}'))
    for pos,key in enumerate(dict.fromkeys([*by_stop,*via]),1):
        links.append(dict(line_id=lid,stop_id=sid(key),position=pos))
        for tm in sorted(set(by_stop.get(key,'').split())):
            times.append(dict(line_id=lid,stop_id=sid(key),day_type='sunday',departure_time=tm+':00'))
line('modelo-alvorada','MA','Modelo / Alvorada','#165aaf',1,'Via Campo/Freitas, São José e FIDENE. Trocas Jost: 09:40, 13:40, 17:40; encerramento após 20:30. Havan substitui o local da coluna quando indicada. O rodapé menciona Havan às 13:20; conferir variante.',
{'alv':'07:00 09:00 10:00 11:00 12:00 13:00 14:00 15:00 16:00 17:00 18:00 19:00 20:00',
'maluq':'07:15 08:15 09:15 10:15 11:15 12:15 14:15 15:15 16:15 17:15 18:15 19:15 20:15',
'modelo':'07:30 08:30 09:30 10:30 11:30 12:30 13:30 14:30 15:30 18:30 19:30 20:30',
'brad':'06:45 07:45 08:45 09:45 10:45 11:45 12:45 13:45 14:45 15:45 16:45 18:45 19:45',
'hci':'06:30','havan':'08:00 13:15 16:30 17:30'},('campo','freitas','fidene','saojose','praca','mtu','schirman','jost','posto'))
line('lambari-cotrijui','LC','Lambari / Cotrijuí','#127454',2,'Atualização anotada 04/02/2018. Via Tia Lucinda/Bona Gente. Variante 06:50 Unimed/Elegê e Dinápolis; 09:15 troca; 12:40 Rodoviária/Havan (local ambíguo); 18:15 Jardim/Rodoviária; encerra 19:45 no Jardim. Esses registros ambíguos não viram horários regulares.',
{'lamb':'14:30','tialuc':'06:30','elege':'07:30 08:30 15:30 16:30','havan':'13:15 13:30 16:00','brad':'07:45 08:45 09:45 10:45 11:45 13:00 13:05 13:45 14:45 15:45 16:45 17:45 19:05',
'cotri':'06:40 08:00 09:05 10:05 11:05 12:05 14:00 15:00 17:00 18:05 19:20','maluq':'06:50 08:15 10:15 11:15 12:15 13:20 14:15 15:15 16:15 17:15 19:30','rod':'09:30 10:30 11:30 17:30 18:45'},('jardim','conjhab','bona','dinapolis','unimed','praca','mtu','schirman','hci','posto','fiat'))
line('herval-jardim','HJ','Herval / Jardim','#a45114',3,'Trocas Fiat 09:05, 13:05 e 17:05; encerramento garagem 20:05. Via Chapesmil/Elegê na primeira volta; Trevo Lambari nas viagens de 17:40 e 18:40. 10:40 não consta na coluna MALUQ. Últimos horários de Minha Casa parecem 18:15 e 19:15, mas estão parcialmente cobertos pela marca d’água; confirmar.',
{'get2':'06:25 07:20 09:20 11:20 14:20 18:20 19:20','get':'06:30 07:30 08:30 09:30 10:30 11:30 12:30 13:30 14:30 15:30 16:30 17:30 18:30 19:30',
'minha':'06:35 07:15 08:15 09:15 10:15 11:15 12:15 13:15 14:15 15:15 16:15 17:15',
'maluq':'06:40 07:40 08:40 09:40 11:40 12:40 13:40 14:40 15:40 16:40 17:40 18:40 19:40',
'jardim':'07:00 08:00 09:00 10:00 11:00 12:00 13:00 14:00 15:00 16:00 17:00 18:00 19:00 19:55',
'brad':'07:10 08:10 09:10 10:10 11:10 12:10 13:10 14:10 15:10 16:05 17:10 18:10 19:10','csu':'06:30','alv':'06:20'},('chapesmil','trevo','elege','herval','saojose','fiat'))
line('saogeraldo-progresso','SP','São Geraldo / Progresso','#763aa4',4,'Tabela datada de 02/11/2016. Trocas Fiat às 09:30, 13:30, 17:30 e 20:35. Registro especial às 19:55 Fiat; Cotrijuí às 20:25, seguido de Maluquinha sem horário explícito.',
{'indep':'06:40 07:40 08:40 09:40 10:40 11:40 12:40 13:40 14:40 15:40 16:40 17:40 18:40 19:45',
'quartel':'06:45 07:45 08:45 09:45 10:45 11:45 12:45 13:45 14:45 15:45 16:45 17:45 18:45',
'brad':'07:00 08:00 09:00 10:00 11:00 12:00 13:00 14:00 15:00 16:00 17:00 18:00 19:00',
'csu':'07:15 08:15 09:15 10:15 11:15 12:15 13:15 14:15 15:15 16:15 17:15 18:15 19:15 20:15',
'maluq':'07:25 08:25 09:25 10:25 11:25 12:25 14:25 15:25 16:25 18:25 19:25','cotri':'20:25'},('saogeraldo','progresso','fiat'))
line('gloria-cotrijui','GC','Glória / Cotrijuí','#ab3564',5,'Atualização anotada 03/04/2018. Retorno pela 13 de Maio e Jorge Leopoldo Weber. Trocas na Bento Gonçalves próximo ao Moinho Ijuí às 09:45, 12:45 e 16:10. APAE e M. SOL são variantes sem hora própria. Encerra 20:00; garagem 20:10.',
{'tneves':'07:00 07:55 08:55 09:55 10:55 11:55 12:55 13:55 14:55 15:55 16:55 17:55 19:00',
'colmeia':'06:30 10:00 14:00 18:00','brad':'07:15 08:10 09:10 10:10 11:10 12:10 13:10 14:10 15:10 17:10 18:10 19:10',
'cotri':'07:35 08:35 09:35 10:35 11:35 12:35 13:35 14:35 15:35 16:35 17:35 18:35 19:35',
'maluq':'07:45 08:45 10:45 11:45 13:45 14:45 15:45 16:45 17:45 18:45 19:45',
'julio':'06:35','hci':'06:45','unimed':'06:50','13maio':'06:55'},('msol','apae','gloria','moinho'))
data=dict(stops=stops,lines=lines,links=links,times=times)
(ROOT/'js/historical-data.js').write_text('// PDF de referência do grupo (domingos, histórico). Gerado por tools/build_historical.py.\nwindow.NAVI_HISTORICAL = '+json.dumps(data,ensure_ascii=False,indent=2)+';\n')
(ROOT/'data/horarios-historicos.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
for name,rows in data.items():
    with (ROOT/'data'/f'{name}.csv').open('w',newline='',encoding='utf-8-sig') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
def sqlval(v):
    if v is None:return 'NULL'
    if isinstance(v,bool):return str(v).lower()
    if isinstance(v,(float,int)):return str(v)
    return "'"+v.replace("'","''")+"'"
def insert(table,rows,conflict='on conflict do nothing'):
    keys=list(rows[0])
    return f'insert into public.{table} ({",".join(keys)}) values\n'+',\n'.join('('+','.join(sqlval(r[k]) for k in keys)+')' for r in rows)+'\n'+conflict+';\n'
sql="""-- NaviUrban v0.6. Arquivo de horários históricos de domingo fornecido pelo grupo.
-- Executar no SQL Editor após setup.sql. Não remove registros nem altera Auth ou RLS.
begin;
alter table public.bus_stops add column if not exists description text;
alter table public.bus_stops add column if not exists verification_status text;
alter table public.bus_stops add column if not exists source_url text;
alter table public.bus_stops add column if not exists coordinate_source text;
alter table public.bus_stops alter column latitude drop not null;
alter table public.bus_stops alter column longitude drop not null;
alter table public.bus_lines add column if not exists is_historical boolean not null default false;
alter table public.bus_lines add column if not exists schedule_note text;
"""
for table,rows in [('bus_stops',stops),('bus_lines',lines),('line_stops',links),('stop_times',times)]:
    sql+=insert(table,rows)
sql+="commit;\n"
(ROOT/'supabase/migration-v0.6.sql').write_text(sql)
print('Referências',len(stops),'mapeadas',sum(s['latitude'] is not None for s in stops),'linhas',len(lines),'horários',len(times),'vínculos',len(links))
