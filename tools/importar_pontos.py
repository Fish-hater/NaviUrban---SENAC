#!/usr/bin/env python3
"""Importa paradas de uma base autorizada. Não envia dados nem acessa o Supabase.
CSV (incluindo GTFS stops.txt), GTFS ZIP, GeoJSON, KML ou JSON do Overpass.
Gera JS estático e SQL idempotente. Valide os resultados antes de publicar.
"""
import argparse, csv, io, json, math, pathlib, re, sys, zipfile
import xml.etree.ElementTree as ET

BBOX=(-28.428,-53.965,-28.35,-53.867)
ROOT=pathlib.Path(__file__).resolve().parents[1]
def text(v):
    return str(v if v is not None else '').strip()
def num(v):
    return float(text(v).replace(',','.'))
def coordinate(row, *keys):
    for key in keys:
        if key in row and text(row[key]):return num(row[key])
    raise ValueError('coordenada ausente')
def field(row,*keys):
    return next((text(row[key]) for key in keys if key in row and text(row[key])), '')
def build(row, i, source, prefix, default_status='imported'):
    lat=coordinate(row,'latitude','stop_lat','lat','Latitude','LAT')
    lon=coordinate(row,'longitude','stop_lon','lon','lng','Longitude','LON')
    if not all(map(math.isfinite,(lat,lon))) or not (BBOX[0]<=lat<=BBOX[2] and BBOX[1]<=lon<=BBOX[3]):
        raise ValueError('fora da área urbana de Ijuí')
    ident=field(row,'id','stop_id','ID','codigo') or f'{lat:.6f}_{lon:.6f}'
    ident=prefix+re.sub(r'[^A-Za-z0-9_.:-]+','-',ident)
    name=field(row,'name','stop_name','nome','Nome','title','ref') or 'Parada sem nome cadastrado'
    if len(name)>300 or len(ident)>250:raise ValueError('nome/ID longo demais')
    desc=field(row,'description','stop_desc','descricao','Descrição','endereco','address')
    status=field(row,'verification_status') or default_status
    if status not in {'imported','verified','osm','regional','terminal','planned'}:status='imported'
    # Importação não comprova verificação em campo; preserve apenas status explícito da fonte.
    return dict(id=ident,name=name,latitude=lat,longitude=lon,is_demo=False,verification_status=status,description=desc,source_url=field(row,'source_url','stop_url') or source)
def csv_rows(content):
    sample=content[:8192]
    try:dialect=csv.Sniffer().sniff(sample,delimiters=',;\t')
    except csv.Error:dialect=csv.excel
    return list(csv.DictReader(io.StringIO(content),dialect=dialect))
def read_rows(path):
    suffix=path.suffix.lower()
    if suffix=='.zip':
        with zipfile.ZipFile(path) as z:
            name=next((n for n in z.namelist() if pathlib.PurePosixPath(n).name.lower()=='stops.txt'),None)
            if not name:raise ValueError('ZIP GTFS sem stops.txt')
            if z.getinfo(name).file_size>50_000_000:raise ValueError('stops.txt excede 50 MB')
            return csv_rows(z.read(name).decode('utf-8-sig')),'gtfs-','imported'
    if suffix in ('.csv','.txt','.tsv'):
        return csv_rows(path.read_text(encoding='utf-8-sig')),'imp-','imported'
    if suffix in ('.json','.geojson'):
        raw=json.loads(path.read_text(encoding='utf-8-sig'))
        if isinstance(raw,dict) and isinstance(raw.get('elements'),list):
            rows=[]
            for item in raw['elements']:
                tags=item.get('tags',{})
                if item.get('type') not in ('node','way','relation') or tags.get('bus')=='no' or tags.get('access')=='private' or tags.get('disused')=='yes' or tags.get('abandoned')=='yes':continue
                coords=item.get('center',item)
                if 'lat' not in coords or 'lon' not in coords:continue
                oid=f"{item['type']}-{item['id']}"
                name=tags.get('name') or tags.get('ref') or 'Parada sem nome cadastrado'
                desc=' · '.join(filter(None,[tags.get('addr:street',''),tags.get('description',''),'Abrigo mapeado' if tags.get('shelter')=='yes' else '']))
                rows.append(dict(id=oid,name=name,lat=coords['lat'],lon=coords['lon'],description=desc,source_url=f"https://www.openstreetmap.org/{item['type']}/{item['id']}",verification_status='terminal' if tags.get('amenity')=='bus_station' else 'osm'))
            return rows,'osm-','osm'
        if isinstance(raw,dict) and raw.get('type')=='FeatureCollection':
            rows=[]
            for f in raw.get('features',[]):
                geom=f.get('geometry') or {}
                if geom.get('type')!='Point':continue
                coords=geom.get('coordinates',[])
                if len(coords)<2:continue
                row=dict(f.get('properties') or {})
                row.update(latitude=coords[1],longitude=coords[0])
                if f.get('id') is not None and not row.get('id'):row['id']=f['id']
                rows.append(row)
            return rows,'imp-','imported'
        if isinstance(raw,list):return raw,'imp-','imported'
        raise ValueError('JSON deve conter pontos, FeatureCollection ou elements do Overpass')
    if suffix=='.kml':
        root=ET.parse(path).getroot();rows=[]
        for i,pm in enumerate(root.findall('.//{*}Placemark'),1):
            point=pm.find('.//{*}Point/{*}coordinates')
            if point is None or not point.text:continue
            coords=point.text.strip().split()[0].split(',')
            if len(coords)<2:continue
            rows.append(dict(id=pm.get('id') or str(i),name=pm.findtext('{*}name',''),description=re.sub(r'<[^>]*>','',pm.findtext('{*}description','')),latitude=coords[1],longitude=coords[0]))
        return rows,'imp-','imported'
    raise ValueError('formato não suportado')
def sqlstr(s):
    return "'"+str(s).replace("'","''")+"'"
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('arquivo',type=pathlib.Path)
    parser.add_argument('--fonte',default='',help='Link HTTPS da fonte original (se disponível)')
    parser.add_argument('--prefixo',help='Prefixo de IDs único da base; use o mesmo em atualizações.')
    parser.add_argument('--saida',type=pathlib.Path,default=ROOT,help='Raiz do projeto')
    args=parser.parse_args()
    rows,prefix,status=read_rows(args.arquivo)
    if args.prefixo:prefix=re.sub(r'[^A-Za-z0-9_-]','-',args.prefixo)+'-'
    accepted={}; errors=[]; duplicates=0
    for i,row in enumerate(rows,1):
        try:
            # GTFS location_type=1 é estação; 0 é parada/plataforma; entradas e nós não são paradas.
            if field(row,'location_type') not in ('','0','1'):continue
            stop=build(row,i,args.fonte,prefix,status)
            if stop['id'] in accepted:
                if accepted[stop['id']]!=stop:raise ValueError('ID duplicado com conteúdo divergente')
                duplicates+=1;continue
            accepted[stop['id']]=stop
        except (ValueError,TypeError,KeyError) as exc:errors.append(f'Linha {i}: {exc}')
    if not accepted:raise SystemExit('Nenhum ponto válido. Nada foi alterado. '+ '; '.join(errors[:8]))
    # Não sobrescreve arquivo anterior: geração em pasta separada permite inspeção e cópia explícita.
    out=args.saida/'importacao';out.mkdir(parents=True,exist_ok=True)
    js=out/'imported-stops.js';sql=out/'importar-pontos.sql';report=out/'relatorio.txt'
    if any(x.exists() for x in (js,sql,report)):raise SystemExit('A pasta importacao já contém resultado. Mova-a antes de gerar novamente.')
    stops=list(accepted.values())
    js.write_text('// Dados importados de fonte indicada pela equipe.\nwindow.NAVI_IMPORTED_STOPS = '+json.dumps(stops,ensure_ascii=True,indent=2)+';\n',encoding='utf-8')
    lines=['begin;','-- Execute APÓS migration-v0.4.sql. Não altera usuários ou registros existentes.']
    for stop in stops:
        values=[sqlstr(stop[k]) for k in ('id','name')]+[str(stop['latitude']),str(stop['longitude']),'false']+[sqlstr(stop[k]) for k in ('verification_status','description','source_url')]
        lines.append('insert into public.bus_stops(id,name,latitude,longitude,is_demo,verification_status,description,source_url) values ('+','.join(values)+') on conflict (id) do nothing;')
    lines.append('commit;')
    sql.write_text('\n'.join(lines)+'\n',encoding='utf-8')
    message=f'{len(stops)} pontos válidos; {len(errors)} rejeitados; {duplicates} duplicados idênticos.\nFonte: {args.fonte or "arquivo fornecido pela equipe"}\n'+'\n'.join(errors)
    report.write_text(message,encoding='utf-8')
    print(message[:2500]);print(f'Gerado em {out}. Confira e copie imported-stops.js para js/; SQL é opcional.')
if __name__=='__main__':
    try:main()
    except (ValueError,OSError,zipfile.BadZipFile,ET.ParseError) as exc:sys.exit(f'Erro: {exc}')
