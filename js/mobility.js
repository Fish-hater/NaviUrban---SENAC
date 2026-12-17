(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const config = window.APP_CONFIG;
  // Região urbana aproximada, não é um limite administrativo oficial.
  const center = [-28.38778, -53.91472];
  const bounds = [[-28.428, -53.965], [-28.35, -53.867]];
  const initialZoom = 14;
  const cityView = [[-28.414,-53.954],[-28.365,-53.877]];
  const t = key => window.TRANSLATIONS[document.documentElement.lang]?.[key] || window.TRANSLATIONS['pt-BR'][key] || key;
  const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  const el = (tag, cls, content) => { const node = document.createElement(tag); if (cls) node.className = cls; if (content !== undefined) node.textContent = content; return node; };
  const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const isInBounds = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && lat >= bounds[0][0] && lat <= bounds[1][0] && lng >= bounds[0][1] && lng <= bounds[1][1];
  const historical=window.NAVI_HISTORICAL||{stops:[],lines:[],links:[],times:[]};
  let dbData={stops:[],lines:[],links:[],times:[]}, osmStops=[], data={stops:[],lines:[],links:[],times:[]};
  let map, markers, locationMarker = null, locationAccuracy = null, locationMessage = null;
  let watchId=null, geoToken=0, gpsPosition=null, manualPosition=null, originMarker=null, choosingOrigin=false;
  let customDestination=null,destinationMarker=null,choosingDestination=false,routeRenderer=null,accuracyRenderer=null;
  let routeLayer=null, routeAbort=null, routeVersion=0, routeStatus=null, routeResult=null, routeConsent=false, lastRouteRequest=0;
  let osmStatus='osmIdle', osmLoading=false, osmAttempted=false, lastOsmRequest=0;
  let leafletLoad = null, selected = null, source = 'local', currentClient = null, configured = false;
  let loaded = false, loading = false, loadVersion = 0, active = false, tileErrors = 0;
  const search = $('stop-search'), filter = $('line-filter'), day = $('day-filter');
  const panelToggle = $('panel-toggle'), panelContent = $('panel-content'), panel = $('mobility-panel');
  const mobileQuery = window.matchMedia('(max-width: 760px)');
  let panelOpen = !mobileQuery.matches;
  function setPanel(open) {
    panelOpen=Boolean(open);
    panel.classList.toggle('collapsed',!panelOpen);
    panelContent.hidden=!panelOpen;
    panelToggle.setAttribute('aria-expanded',String(panelOpen));
    const key=panelOpen?'collapsePanel':'expandPanel';
    panelToggle.dataset.i18nAria=key;
    panelToggle.setAttribute('aria-label',t(key));
    panelToggle.title=t(key);
    if(map && active)requestAnimationFrame(()=>map?.invalidateSize({pan:false}));
  }
  panelToggle.addEventListener('click',()=>setPanel(!panelOpen));
  mobileQuery.addEventListener('change',event=>setPanel(!event.matches));
  setPanel(panelOpen);
  const safeColor = value => /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#124ea0';
  const findLines = stop => data.links.filter(link => link.stop_id === stop.id).map(link => data.lines.find(line => line.id === link.line_id)).filter(Boolean);
  const isSample = stop => !!stop.is_demo || findLines(stop).some(line => line.is_demo);
  const stopById = id => data.stops.find(stop => stop.id === id);
  const visibleStops = () => {
    const query = normalize(search.value.trim()), lineId = filter.value;
    return data.stops.filter(stop => {
      const lines = findLines(stop);
      return (!lineId || lines.some(line => line.id === lineId)) && (!query || normalize([stop.id,stop.name,stop.description,...lines.flatMap(l => [l.code,l.name])].join(' ')).includes(query));
    });
  };
  const stopLabel = stop => stop.name;
  const statusKey = stop => ({regional:'regionalStop',terminal:'mappedTerminal',planned:'plannedStop',imported:'importedStop',osm:'osmStop',verified:'verifiedStop',approximate:'approximateStop',unlocated:'unlocatedStop'})[stop.verification_status] || 'registeredStop';
  const stopKind = stop => ['approximate','unlocated'].includes(stop.verification_status)?stop.verification_status:stop.verification_status==='planned'?'planned':['regional','terminal'].includes(stop.verification_status)?'regional':'';
  function mergeData(){
    const byId=new Map();
    for(const stop of [...osmStops,...window.NAVI_STOPS,...(window.NAVI_IMPORTED_STOPS||[]),...historical.stops,...dbData.stops]) {
      if(stop.is_demo)continue;
      if(!isInBounds(stop.latitude,stop.longitude) && !(stop.latitude==null && stop.longitude==null && stop.verification_status==='unlocated'))continue;
      byId.set(stop.id,{...byId.get(stop.id),...stop});
    }
    const stops=[...byId.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
    const lineMap=new Map();
    for(const line of [...historical.lines,...dbData.lines]){
      if(line.is_demo)continue;
      const previous=lineMap.get(line.id);
      lineMap.set(line.id,{...previous,...line,is_historical:previous?.is_historical||line.is_historical,schedule_note:line.schedule_note||previous?.schedule_note});
    }
    const lines=[...lineMap.values()];
    const ids=new Set(stops.map(s=>s.id)), lineIds=new Set(lines.map(l=>l.id));
    const dedup=(rows,key)=>[...new Map(rows.map(row=>[key(row),row])).values()].filter(l=>ids.has(l.stop_id)&&lineIds.has(l.line_id));
    const migrated=new Set(dbData.lines.filter(l=>l.is_historical).map(l=>l.id));
    const links=dedup([...historical.links.filter(l=>!migrated.has(l.line_id)),...dbData.links],l=>l.line_id+'|'+l.stop_id);
    const times=dedup([...historical.times.filter(l=>!migrated.has(l.line_id)),...dbData.times],l=>l.line_id+'|'+l.stop_id+'|'+l.day_type+'|'+String(l.departure_time).slice(0,5));
    data={stops,lines,links,times};
  }
  mergeData();
  function linkToSource(url,label){
    try {const u=new URL(url);if(u.protocol!=='https:')return null;const a=el('a','source-link',label);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';return a;}catch{return null;}
  }
  function renderPending(){
    const list=$('pending-list');list.replaceChildren();
    for(const stop of window.NAVI_UNLOCATED){
      const item=el('div','pending-item');item.append(el('strong','',stop.name),el('p','',stop.description));
      const a=linkToSource(stop.source_url,t('sourceLink'));if(a)item.append(a);list.append(item);
    }
  }
  function updateOsmStatus(){
    $('osm-refresh').disabled=osmLoading||Date.now()-lastOsmRequest<60000;
    $('osm-message').textContent=t(osmStatus)+(osmStops.length?' · '+osmStops.length:'');
  }
  function parseOsm(payload){
    const out=[];
    for(const item of payload.elements||[]){
      const tags=item.tags||{}, lat=item.lat??item.center?.lat, lng=item.lon??item.center?.lon;
      if(!['node','way','relation'].includes(item.type)||!Number.isFinite(item.id)||!Number.isFinite(lat)||!Number.isFinite(lng)||!isInBounds(lat,lng))continue;
      if(tags.bus==='no'||tags.disused==='yes'||tags.abandoned==='yes'||tags.access==='private')continue;
      const regional=tags.amenity==='bus_station';
      const details=[tags['addr:street'],tags['addr:housenumber']].filter(Boolean).join(', ');
      const desc=[details,tags.description,tags.shelter==='yes'?t('shelterMapped'):null,tags.bench==='yes'?t('benchMapped'):null].filter(Boolean).join(' · ');
      const name=tags.name||tags['public_transport:ref']||tags.ref|| (details?t('unnamedStop')+' — '+details:t('unnamedStop')+' #'+item.id);
      out.push({id:'osm-'+item.type+'-'+item.id,name,latitude:lat,longitude:lng,is_demo:false,verification_status:regional?'terminal':'osm',description:desc,source_url:'https://www.openstreetmap.org/'+item.type+'/'+item.id,osm_unnamed:!tags.name&&!tags.ref&&!tags['public_transport:ref']&&!details});
    }
    return out;
  }
  const osmCacheKey='navi-osm-ijui-v2';
  function readOsmCache(){
    try{const cached=JSON.parse(localStorage.getItem(osmCacheKey)||'null');if(cached&&Array.isArray(cached.payload?.elements)){osmStops=parseOsm(cached.payload);osmStatus='osmCached';mergeData();return osmStops.length>0&&Date.now()-cached.at<7*86400000;}}catch{}
    return false;
  }
  async function loadOsm(){
    if(osmLoading||Date.now()-lastOsmRequest<60000)return;
    osmLoading=true;osmAttempted=true;lastOsmRequest=Date.now();osmStatus='osmLoading';updateOsmStatus();
    const bbox='-28.428,-53.965,-28.35,-53.867';
    // Uma consulta pequena, fixa na cidade; jamais utiliza a localização do usuário.
    const query='[out:json][timeout:20];rel["route"="bus"]('+bbox+')->.routes;(nwr["highway"="bus_stop"]('+bbox+');nwr["public_transport"="platform"]["bus"="yes"]('+bbox+');nwr["public_transport"="stop_position"]["bus"="yes"]('+bbox+');nwr["public_transport"="station"]["bus"="yes"]('+bbox+');nwr["amenity"="bus_station"]('+bbox+');node(r.routes:"stop")('+bbox+');node(r.routes:"platform")('+bbox+');way(r.routes:"platform")('+bbox+'););out center;';
    let success=false,empty=false;
    try{
      for(const endpoint of [...new Set([config.overpassUrl,config.overpassFallback].filter(Boolean))]){
        const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),28000);
        try{
          const url=new URL(endpoint);url.searchParams.set('data',query);
          const response=await fetch(url,{signal:controller.signal,credentials:'omit'});
          if(!response.ok)throw new Error('Overpass');
          const payload=await response.json();if(!Array.isArray(payload.elements)||payload.remark)throw new Error('Incomplete Overpass result');
          const parsed=parseOsm(payload);if(!parsed.length){empty=true;continue;}
          osmStops=parsed;osmStatus='osmLoaded';success=true;
          try{localStorage.setItem(osmCacheKey,JSON.stringify({at:Date.now(),payload}));}catch{}
          break;
        }catch{}finally{clearTimeout(timeout);}
      }
      if(!success)osmStatus=osmStops.length?'osmCachedError':empty?'osmEmpty':'osmError';
      mergeData();if(active)render();
    }finally{osmLoading=false;updateOsmStatus();setTimeout(updateOsmStatus,60000);}
  }
  function maybeLoadOsm(){if(!osmAttempted){osmAttempted=true;if(!readOsmCache())loadOsm();else {renderFilters();render();}}}
  $('osm-refresh').addEventListener('click',loadOsm);
  function updateStatus() {
    let key = loading ? 'dataLoading' : source === 'remote' ? 'dataRemote' : source === 'fallback' ? 'dataFallback' : 'dataLocal';
    $('data-label').dataset.i18n=key; $('data-label').textContent=t(key);
    $('data-indicator').classList.toggle('connected', source === 'remote' && !loading);
    $('reload-data').disabled=loading;
    key=source==='fallback'?'researchFallback':'researchNotice';
    $('notice-text').dataset.i18n=key; $('notice-text').textContent=t(key);
    $('map-notice').classList.toggle('connected',false);
    $('map-demo-tag').hidden=false;
    updateOsmStatus();
  }
  function renderFilters() {
    const old=filter.value;
    filter.replaceChildren();
    const all=el('option','',t('allLines')); all.value=''; all.dataset.i18n='allLines'; filter.append(all);
    for (const line of data.lines) {
      const option=el('option','',line.code+' — '+line.name+(line.is_historical?' · '+t('historicalShort'):line.is_demo?' ('+t('exampleTag')+')':''));
      option.value=line.id; filter.append(option);
    }
    filter.value=data.lines.some(l=>l.id===old)?old:'';
  }
  function showLocationMessage(key) {
    locationMessage=key;
    $('location-message').hidden=!key;
    $('location-message').textContent=key?t(key):'';
  }
  function selectStop(id, fromMap=false) {
    setPanel(true);
    if(selected!==id||customDestination)clearRoute(false);
    resetCustomDestination();
    selected=id; render();
    const stop=stopById(id);
    if (map && stop && isInBounds(stop.latitude,stop.longitude)) { map.panTo([stop.latitude,stop.longitude],{animate:true}); }
    if (fromMap) requestAnimationFrame(()=>$('stop-detail').scrollIntoView({behavior:'smooth',block:'nearest'}));
  }
  function closeDetail() {
    clearRoute(false);selected=null;resetCustomDestination();render();
  }
  function renderDetail() {
    const detail=$('stop-detail'), stop=stopById(selected);
    detail.hidden=!stop; detail.replaceChildren();
    if (!stop) return;
    const head=el('div','detail-head'), titleBox=el('div');
    titleBox.append(el('small','',t(statusKey(stop))),el('h3','',stop.name));
    const close=el('button','icon-button'); close.type='button'; close.innerHTML=icon('close'); close.setAttribute('aria-label',t('closeDetail')); close.addEventListener('click',closeDetail); head.append(titleBox,close); detail.append(head);
    if(stop.description)detail.append(el('p','stop-description',stop.description));
    const sourceLink=linkToSource(stop.source_url,t('sourceLink'));
    const coordsLink=linkToSource(stop.coordinate_source,t('coordinateSource'));
    if(sourceLink||coordsLink){const refs=el('div','stop-sources');if(sourceLink)refs.append(sourceLink);if(coordsLink)refs.append(coordsLink);detail.append(refs);}
    if(['osm','terminal','planned','imported'].includes(stop.verification_status))detail.append(el('p','detail-notice',t('confirmStop')));
    if(stop.verification_status==='approximate')detail.append(el('p','detail-notice historical-notice',t('approximateWarning')));
    if(isInBounds(stop.latitude,stop.longitude))detail.append(buildRouteControls());
    else detail.append(el('p','detail-notice',t('noCoordinate')));
    const relevant=findLines(stop).filter(l=>!filter.value||filter.value===l.id);
    if(relevant.some(line=>line.is_historical))detail.append(el('p','detail-notice historical-notice',t('historyWarning')));
    else detail.append(el('p','detail-notice',t(isSample(stop)?'demoSchedule':'realSchedule')));
    if (!relevant.length) detail.append(el('p','schedule-empty',t('noLines')));
    for (const line of relevant) {
      const block=el('div','schedule-block'), heading=el('div','schedule-heading'), badge=el('span','line-badge',line.code); badge.style.backgroundColor=safeColor(line.color);
      heading.append(badge,el('span','',line.name+(line.is_demo?' · '+t('exampleTag'):''))); block.append(heading);
      const slots=[...new Set(data.times.filter(slot=>slot.stop_id===stop.id && slot.line_id===line.id && (slot.day_type==='daily'||slot.day_type===day.value)).map(slot=>String(slot.departure_time).slice(0,5)))].sort();
      if (slots.length) { const timesEl=el('div','schedule-times'); slots.forEach(slot=>timesEl.append(el('span','time-tag',slot))); block.append(timesEl); }
      else block.append(el('p','schedule-empty',t(line.is_historical&&day.value!=='sunday'?'onlySunday':line.is_historical?'noHistoricalTime':'noSchedules')));
      if(line.is_historical&&line.schedule_note){const notes=el('details','line-notes');notes.append(el('summary','',t('lineNotes')),el('p','',line.schedule_note));block.append(notes);}
      detail.append(block);
    }

  }
  function renderList(stops) {
    const list=$('stop-list'); list.replaceChildren();
    $('stop-count').textContent=String(stops.length);
    $('empty-stops').hidden=stops.length>0;
    for(const stop of stops) {
      const row=el('li'), button=el('button','stop-card');
      button.type='button'; button.dataset.stopId=stop.id; button.setAttribute('aria-pressed',String(selected===stop.id));
      const mark=el('span','stop-card-icon'); mark.innerHTML=icon('bus');mark.classList.add(stopKind(stop)||'ordinary');
      const copy=el('span','stop-card-copy'), lines=findLines(stop);
      copy.append(el('strong','',stop.name),el('small','',t(statusKey(stop))+' · '+(lines.map(l=>l.code).join(', ')||t('noLines'))));
      button.append(mark,copy); const arrow=el('span'); arrow.innerHTML=icon('chevron'); arrow.style.transform='rotate(-90deg)'; button.append(arrow); button.addEventListener('click',()=>{selectStop(stop.id); $('stop-detail').scrollIntoView({block:'nearest'});});
      row.append(button); list.append(row);
    }
  }
  function renderMarkers(stops) {
    if(!map || !markers) return;
    markers.clearLayers();
    for (const stop of stops) {
      if (!isInBounds(stop.latitude,stop.longitude)) continue;
      const divIcon=L.divIcon({className:'bus-map-icon',html:'<span class="bus-marker'+(stop.id===selected?' selected':'')+' '+stopKind(stop)+'">'+icon('bus')+'</span>',iconSize:[34,34],iconAnchor:[17,17]});
      const marker=L.marker([stop.latitude,stop.longitude],{icon:divIcon,title:stopLabel(stop),alt:stopLabel(stop),keyboard:true,bubblingMouseEvents:true,zIndexOffset:stop.id===selected?500:0});
      const tooltip=el('span','',stop.name+' · '+t(statusKey(stop)));
      marker.bindTooltip(tooltip,{direction:'top',offset:[0,-17]});
      marker.on('click',()=>{if(!choosingOrigin&&!choosingDestination)selectStop(stop.id,true);});
      marker.addTo(markers);
    }
  }
  function render() {
    const stops=visibleStops();
    if(selected && !stops.some(stop=>stop.id===selected)){clearRoute(false);selected=null;}
    updateStatus(); renderDetail(); renderList(stops); renderMarkers(stops);
    showLocationMessage(locationMessage);renderPending();updateRouteUI();updateLocateButton();
  }
  function loadLeaflet() {
    if (window.L?.map) return Promise.resolve();
    if (leafletLoad) return leafletLoad;
    leafletLoad=new Promise((resolve,reject)=>{
      const script=document.createElement('script'); script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; script.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='; script.crossOrigin='anonymous';
      const timer=setTimeout(()=>{script.remove();reject(new Error('Leaflet timeout'));},12000);
      script.onload=()=>{clearTimeout(timer);window.L?.map?resolve():reject(new Error('Leaflet unavailable'));};
      script.onerror=()=>{clearTimeout(timer);script.remove();reject(new Error('Leaflet unavailable'));}; document.head.append(script);
    }).catch(err=>{leafletLoad=null;throw err;});
    return leafletLoad;
  }
  async function ensureMap() {
    if (map) { requestAnimationFrame(()=>map?.invalidateSize()); return; }
    try {
      await loadLeaflet();
      if (!active || map) return;
      map=L.map('city-map',{zoomControl:false,maxBounds:bounds,maxBoundsViscosity:1,minZoom:13,maxZoom:19,worldCopyJump:false,preferCanvas:true}).setView(center,initialZoom);
      map.createPane('naviRoute');map.getPane('naviRoute').style.zIndex='450';map.getPane('naviRoute').style.pointerEvents='none';
      map.createPane('naviAccuracy');map.getPane('naviAccuracy').style.zIndex='440';map.getPane('naviAccuracy').style.pointerEvents='none';
      map.createPane('naviPosition');map.getPane('naviPosition').style.zIndex='675';map.getPane('naviPosition').style.pointerEvents='none';
      routeRenderer=L.canvas({pane:'naviRoute',padding:.4});accuracyRenderer=L.canvas({pane:'naviAccuracy',padding:.3});
      const tiles=L.tileLayer(config.mapTiles||'https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:config.mapAttribution||'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'});
      tiles.on('loading',()=>{tileErrors=0;});
      tiles.on('tileerror',()=>{tileErrors++;$('tile-message').hidden=false;});
      tiles.on('load',()=>{$('tile-message').hidden=tileErrors===0;});
      tiles.addTo(map); markers=L.layerGroup().addTo(map);
      map.attributionControl.addAttribution('<a href="https://www.openstreetmap.org/fixthemap">Corrigir mapa / Fix map</a>');
      map.on('click',event=>{
        if(!choosingOrigin&&!choosingDestination)return;
        const {lat,lng}=event.latlng;if(!isInBounds(lat,lng))return;
        if(choosingDestination){choosingDestination=false;customDestination=[lat,lng];selected=null;destinationMarker?.remove();destinationMarker=pointMarker(customDestination,'destination');$('city-map').classList.remove('choose-origin');routeStatus=routeOrigin()?'destinationChosen':'destinationNeedsOrigin';render();return;}
        choosingOrigin=false;manualPosition=[lat,lng];$('city-map').classList.remove('choose-origin');
        if(originMarker)originMarker.remove();
        originMarker=pointMarker(manualPosition,'origin');
        routeStatus='originChosen';updateRouteUI();renderDetail();
      });
      centerMap();
      $('map-unavailable').hidden=true; $('map-controls').hidden=false;
      renderMarkers(visibleStops()); requestAnimationFrame(()=>map?.invalidateSize());
    } catch {
      if (map) { map.remove(); map=null; markers=null; }
      $('map-controls').hidden=true; $('map-unavailable').hidden=false;
    }
  }
  async function readTable(client, table, fields, orders) {
    const rows=[], size=500;
    // Paginação evita o limite padrão de registros por resposta; chaves estáveis evitam repetições.
    for(let start=0;start<50000;start+=size) {
      let query=client.from(table).select(fields);
      for(const field of orders) query=query.order(field,{ascending:true});
      const result=await query.range(start,start+size-1);
      if(result.error) throw result.error;
      rows.push(...result.data);
      if(result.data.length<size) return rows;
    }
    throw new Error('Too many rows for this prototype');
  }
  async function loadData() {
    if(loading) return;
    const version=++loadVersion; loading=true; updateStatus();
    try {
      if(configured && currentClient) {
        const [stops,lines,links,times]=await Promise.all([
          readTable(currentClient,'bus_stops','*',['id']),
          readTable(currentClient,'bus_lines','*',['id']),
          readTable(currentClient,'line_stops','line_id,stop_id,position',['line_id','position']),
          readTable(currentClient,'stop_times','line_id,stop_id,day_type,departure_time',['line_id','stop_id','day_type','departure_time'])
        ]);
        if(version!==loadVersion) return;
        dbData={stops,lines,links,times};source='remote';
      } else { dbData={stops:[],lines:[],links:[],times:[]}; source=configured?'fallback':'local'; }
    } catch {
      if(version!==loadVersion) return;
      source='fallback';
    } finally {
      if(version===loadVersion) { loading=false;loaded=true;mergeData();renderFilters();render(); }
    }
  }
  function todayType(){const dow=new Date().getDay();return dow===0?'sunday':dow===6?'saturday':'weekday';}
  day.value=historical.lines.length?'sunday':todayType();
  search.addEventListener('input',render);
  filter.addEventListener('change',render);
  day.addEventListener('change',renderDetail);
  function centerMap(){
    if(!map)return;
    const left=mobileQuery.matches?20:Math.min(panel.offsetWidth+36,Math.max(20,$('city-map').clientWidth-280));
    map.fitBounds(cityView,{paddingTopLeft:[left,28],paddingBottomRight:[28,44],maxZoom:initialZoom,animate:false});
  }
  if(window.ResizeObserver){
    const observer=new ResizeObserver(()=>{if(map&&active&&$('city-map').clientHeight>0)map.invalidateSize({pan:false});});
    observer.observe($('city-map'));
  }
  $('reset-map').addEventListener('click',centerMap);
  $('zoom-in').addEventListener('click',()=>map?.zoomIn());
  $('zoom-out').addEventListener('click',()=>map?.zoomOut());
  $('retry-map').addEventListener('click',ensureMap);
  $('reload-data').addEventListener('click',loadData);
  function pointMarker(position,kind){
    const css='navi-'+kind;
    return L.marker(position,{pane:'naviPosition',icon:L.divIcon({className:css+'-icon',html:'<span class="'+css+'-dot"></span>',iconSize:[22,22],iconAnchor:[11,11]}),interactive:false,keyboard:false,zIndexOffset:kind==='position'?2000:1000}).addTo(map);
  }
  function fitPosition(position){
    map.setView(position,16);
    if(!mobileQuery.matches&&panelOpen&&$('city-map').clientWidth-panel.offsetWidth>120)map.panBy([-Math.round(panel.offsetWidth/2),0],{animate:false});
  }
  function updateLocateButton(){
    const button=$('locate-me'), key=watchId===null?'myLocation':'stopTracking';
    button.dataset.i18nAria=key;button.setAttribute('aria-label',t(key));button.title=t(key);button.setAttribute('aria-pressed',String(watchId!==null));button.classList.toggle('tracking',watchId!==null);
  }
  function stopTracking(message=null){
    geoToken++;if(watchId!==null)navigator.geolocation?.clearWatch(watchId);watchId=null;gpsPosition=null;
    if(locationMarker)locationMarker.remove();if(locationAccuracy)locationAccuracy.remove();locationMarker=locationAccuracy=null;
    showLocationMessage(message);updateLocateButton();
  }
  function startTracking(){
    if(!map||!navigator.geolocation||!window.isSecureContext){showLocationMessage('locationUnavailable');return;}
    if(watchId!==null)return;
    const token=++geoToken;showLocationMessage('locating');
    watchId=navigator.geolocation.watchPosition(position=>{
      if(!active||token!==geoToken||!map)return;
      const {latitude,longitude,accuracy}=position.coords;
      if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||!isInBounds(latitude,longitude)){
        gpsPosition=null;if(locationMarker)locationMarker.remove();if(locationAccuracy)locationAccuracy.remove();locationMarker=locationAccuracy=null;showLocationMessage('locationOutside');updateRouteUI();renderDetail();return;
      }
      const first=!gpsPosition;gpsPosition=[latitude,longitude];
      if(!locationMarker)locationMarker=pointMarker(gpsPosition,'position');
      else locationMarker.setLatLng(gpsPosition);
      locationMarker.getElement()?.classList.remove('stale-position');
      if(Number.isFinite(accuracy)&&accuracy>0){if(!locationAccuracy)locationAccuracy=L.circle(gpsPosition,{radius:accuracy,renderer:accuracyRenderer,pane:'naviAccuracy',color:'#238df4',weight:1,fillOpacity:.12,interactive:false}).addTo(map);else locationAccuracy.setLatLng(gpsPosition).setRadius(accuracy);}else{locationAccuracy?.remove();locationAccuracy=null;}
      if(first&&!choosingOrigin&&!routeResult&&!manualPosition)fitPosition(gpsPosition);
      showLocationMessage('locationLive');updateRouteUI();
      if(first)renderDetail();
    },error=>{
      if(!active||token!==geoToken)return;
      if(error.code===1){stopTracking('locationDenied');renderDetail();}
      else {gpsPosition=null;locationAccuracy?.remove();locationAccuracy=null;locationMarker?.getElement()?.classList.add('stale-position');showLocationMessage(locationMarker?'locationStale':'locationWaiting');updateRouteUI();renderDetail();}
    },{enableHighAccuracy:true,timeout:15000,maximumAge:5000});
    updateLocateButton();
  }
  $('locate-me').addEventListener('click',()=>{if(watchId!==null){stopTracking('locationStopped');renderDetail();}else startTracking();});
  function routeOrigin(){return manualPosition||gpsPosition;}
  function routeDestination(){const stop=stopById(selected);return customDestination||(stop&&isInBounds(stop.latitude,stop.longitude)?[stop.latitude,stop.longitude]:null);}
  function updateRouteUI(){
    $('route-box').hidden=!routeStatus;
    $('route-message').textContent=routeStatus?t(routeStatus):'';
    $('route-metrics').hidden=!routeResult;
    if(routeResult){
      const {distance,duration}=routeResult;
      const locale=document.documentElement.lang;
      const d=distance<1000?Math.round(distance)+' m':new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(distance/1000)+' km';
      $('route-metrics').textContent=d+' · '+Math.max(1,Math.round(duration/60))+' min';
    }
    $('route-recalculate').textContent=t(routeResult?'recalculateRoute':'calculateRoute');
    $('route-recalculate').hidden=!routeStatus||!routeDestination()||!routeOrigin()||routeStatus==='routing'||choosingOrigin||choosingDestination;
    $('route-origin-options').hidden=!routeStatus||!routeDestination()||!!routeOrigin()||choosingOrigin||choosingDestination;
    $('custom-destination').setAttribute('aria-pressed',String(choosingDestination));
  }
  function clearRoute(resetOrigin=false){
    routeVersion++;routeAbort?.abort();routeAbort=null;
    if(routeLayer)routeLayer.remove();routeLayer=null;routeResult=null;routeStatus=null;
    choosingOrigin=false;choosingDestination=false;$('city-map').classList.remove('choose-origin');
    if(resetOrigin){manualPosition=null;if(originMarker)originMarker.remove();originMarker=null;routeConsent=false;}
    updateRouteUI();
  }
  function chooseManualOrigin(){
    if(!map)return;
    clearRoute(true);choosingOrigin=true;routeStatus='chooseOrigin';$('city-map').classList.add('choose-origin');
    if(mobileQuery.matches)setPanel(false);updateRouteUI();
  }
  function useGpsOrigin(){
    clearRoute(true);if(customDestination)routeStatus='destinationNeedsOrigin';if(!gpsPosition)startTracking();updateRouteUI();renderDetail();
  }
  function buildRouteControls(){
    const block=el('div','route-controls');
    const origin=routeOrigin();
    block.append(el('p','route-origin-label',manualPosition?t('manualOrigin'):gpsPosition?t('gpsOrigin'):t('noOrigin')));
    const go=el('button','directions-link',t(stopById(selected)?.verification_status==='approximate'?'walkApproximate':'walkDirections'));go.type='button';go.disabled=!map||!origin||routeStatus==='routing';
    go.addEventListener('click',calculateRoute);block.append(go);
    const buttons=el('div','origin-buttons');
    const gps=el('button','origin-button',t('useGps'));gps.type='button';gps.disabled=!map;gps.addEventListener('click',useGpsOrigin);buttons.append(gps);
    const manual=el('button','origin-button',t('chooseOnMap'));manual.type='button';manual.disabled=!map;manual.addEventListener('click',chooseManualOrigin);buttons.append(manual);block.append(buttons);
    block.append(el('p','route-privacy',t('routePrivacy')));
    const attribution=linkToSource('https://routing.openstreetmap.de/about.html',t('routeProvider'));if(attribution)block.append(attribution);
    return block;
  }
  function decodePolyline6(encoded){
    let i=0,lat=0,lon=0;const points=[];
    function delta(){let result=0,shift=0,b;do{if(i>=encoded.length||shift>30)throw Error('Polyline inválida');b=encoded.charCodeAt(i++)-63;if(b<0||b>63)throw Error('Polyline inválida');result|=(b&31)<<shift;shift+=5;}while(b>=32);return result&1?~(result>>1):result>>1;}
    while(i<encoded.length){lat+=delta();lon+=delta();points.push([lat/1e6,lon/1e6]);}return points;
  }
  async function routeFetch(url,signal,headers={}){
    const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,16000);
    signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();
    try{const result=await fetch(url,{signal:controller.signal,credentials:'omit',headers});if(!result.ok)throw Error('HTTP '+result.status);return await result.json();}
    finally{clearTimeout(timer);signal.removeEventListener('abort',abort);}
  }
  function validateRoute(route){
    if(!route||!Array.isArray(route.points)||route.points.length<2||!Number.isFinite(route.distance)||!Number.isFinite(route.duration)||route.distance<0||route.duration<0||route.points.some(p=>!Number.isFinite(p[0])||!Number.isFinite(p[1])||Math.abs(p[0])>90||Math.abs(p[1])>180))throw Error('Geometria inválida');
    return route;
  }
  async function requestRoute(origin,dest,signal){
    const coord=p=>p[1].toFixed(6)+','+p[0].toFixed(6);
    try{
      const url=config.routingUrl.replace(/\/$/,'')+'/'+coord(origin)+';'+coord(dest)+'?overview=full&geometries=geojson&steps=false&alternatives=false';
      const result=await routeFetch(url,signal),r=result.routes?.[0];
      if(result.code!=='Ok'||r?.geometry?.type!=='LineString')throw Error('Sem rota OSRM');
      return validateRoute({provider:'OSRM',points:r.geometry.coordinates.map(p=>[p[1],p[0]]),distance:r.distance,duration:r.duration});
    }catch(err){if(signal.aborted||!config.valhallaUrl)throw err;}
    const url=new URL(config.valhallaUrl);
    url.searchParams.set('json',JSON.stringify({locations:[{lat:origin[0],lon:origin[1]},{lat:dest[0],lon:dest[1]}],costing:'pedestrian',units:'kilometers',shape_format:'polyline6'}));
    const result=await routeFetch(url,signal,{'X-Client-Id':config.routingClientId||'NaviUrban-academic'}),trip=result.trip;
    if(!trip?.legs?.length)throw Error('Sem rota Valhalla');
    return validateRoute({provider:'Valhalla',points:trip.legs.flatMap(leg=>decodePolyline6(leg.shape)),distance:trip.summary.length*1000,duration:trip.summary.time});
  }
  async function calculateRoute(){
    const dest=routeDestination(), origin=routeOrigin();
    if(!map||!dest||!origin||!active||routeStatus==='routing')return;
    if(Date.now()-lastRouteRequest<1000)return;
    // Uma solicitação explícita do usuário; nunca enviar atualizações contínuas de GPS.
    if(!routeConsent){if(!window.confirm(t('routeConsent')))return;routeConsent=true;}
    clearRoute(false);
    const version=++routeVersion, controller=new AbortController();routeAbort=controller;lastRouteRequest=Date.now();
    routeStatus='routing';updateRouteUI();renderDetail();
    try{
      const route=await requestRoute(origin,dest,controller.signal);
      if(version!==routeVersion||!active)return;
      const points=route.points, options={renderer:routeRenderer,pane:'naviRoute',interactive:false,lineCap:'round',lineJoin:'round'};
      routeLayer=L.layerGroup([L.polyline(points,{...options,color:'#fff',weight:11,opacity:1}),L.polyline(points,{...options,color:'#145cde',weight:6,opacity:1})]).addTo(map);
      map.attributionControl.addAttribution('Rotas: <a href="https://routing.openstreetmap.de/about.html">OSRM / FOSSGIS</a> · <a href="https://valhalla.github.io/valhalla/">Valhalla</a>');
      routeResult=route;routeStatus='routeReady';
      if(mobileQuery.matches)setPanel(false);
      requestAnimationFrame(()=>{
        if(version!==routeVersion||!map)return;
        map.invalidateSize({pan:false});
        const left=mobileQuery.matches?24:panelOpen?Math.min(panel.offsetWidth+42,Math.max(24,$('city-map').clientWidth-180)):24;
        map.fitBounds(L.latLngBounds([...points,origin,dest]),{paddingTopLeft:[left,Math.min(120,$('city-map').clientHeight/4)],paddingBottomRight:[65,Math.min(120,$('city-map').clientHeight/4)],maxZoom:17,animate:false});
      });
    }catch{if(version===routeVersion&&active)routeStatus='routeError';}
    finally{if(version===routeVersion){routeAbort=null;updateRouteUI();renderDetail();}}
  }
  function resetCustomDestination(){customDestination=null;destinationMarker?.remove();destinationMarker=null;}
  $('route-clear').addEventListener('click',()=>{clearRoute(true);resetCustomDestination();renderDetail();});
  $('route-use-gps').addEventListener('click',useGpsOrigin);
  $('route-use-manual').addEventListener('click',chooseManualOrigin);
  $('custom-destination').addEventListener('click',()=>{
    if(!map)return;
    clearRoute(false);resetCustomDestination();selected=null;choosingDestination=true;routeStatus='chooseDestinationHint';
    $('city-map').classList.add('choose-origin');if(mobileQuery.matches)setPanel(false);render();
  });
  $('route-recalculate').addEventListener('click',calculateRoute);
  window.addEventListener('pagehide',()=>{stopTracking();clearRoute(true);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&watchId!==null){stopTracking('locationStopped');renderDetail();updateRouteUI();}});
  window.NaviUrbanMap={
    show(client,isConfigured){
      const wasActive=active;active=true;if(!wasActive&&!loaded)setPanel(!mobileQuery.matches);const switched=currentClient!==client||configured!==isConfigured;
      currentClient=client;configured=isConfigured;
      if(switched){loadVersion++;loading=false;loaded=false;}
      if(!loaded&&!loading){renderFilters();render();loadData();}
      ensureMap().then(()=>{if(active)renderDetail();});maybeLoadOsm();
    },
    hide(reset=false){
      active=false;stopTracking();clearRoute(true);resetCustomDestination();
      if(reset){selected=null;search.value='';filter.value='';day.value=historical.lines.length?'sunday':todayType();loadVersion++;loading=false;loaded=false;currentClient=null;dbData={stops:[],lines:[],links:[],times:[]};source='local';mergeData();renderFilters();render();}
    },
    translate(){renderFilters();render();setPanel(panelOpen);}
  };
})();
