(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const config = window.APP_CONFIG;
  // Região urbana aproximada, não é um limite administrativo oficial.
  const center = [-28.38778, -53.91472];
  const bounds = [[-28.428, -53.965], [-28.35, -53.867]];
  const initialZoom = 14;
  const cityView = [[-28.408,-53.954],[-28.370,-53.895]];
  const t = key => window.TRANSLATIONS[document.documentElement.lang]?.[key] || window.TRANSLATIONS['pt-BR'][key] || key;
  const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  const el = (tag, cls, content) => { const node = document.createElement(tag); if (cls) node.className = cls; if (content !== undefined) node.textContent = content; return node; };
  const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const isInBounds = (lat, lng) => lat >= bounds[0][0] && lat <= bounds[1][0] && lng >= bounds[0][1] && lng <= bounds[1][1];
  let dbData={stops:[],lines:[],links:[],times:[]}, osmStops=[], data={stops:window.NAVI_STOPS,lines:[],links:[],times:[]};
  let map, markers, locationMarker = null, locationAccuracy = null, locationMessage = null;
  let watchId=null, geoToken=0, gpsPosition=null, manualPosition=null, originMarker=null, choosingOrigin=false;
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
  const statusKey = stop => ({regional:'regionalStop',terminal:'mappedTerminal',planned:'plannedStop',osm:'osmStop',verified:'verifiedStop'})[stop.verification_status] || 'registeredStop';
  const stopKind = stop => stop.verification_status==='planned'?'planned':['regional','terminal'].includes(stop.verification_status)?'regional':'';
  function mergeData(){
    const byId=new Map();
    for(const stop of [...osmStops,...window.NAVI_STOPS,...dbData.stops]) {
      if(stop.is_demo||!Number.isFinite(stop.latitude)||!Number.isFinite(stop.longitude)||!isInBounds(stop.latitude,stop.longitude))continue;
      byId.set(stop.id,{...byId.get(stop.id),...stop});
    }
    const stops=[...byId.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
    const lines=dbData.lines.filter(l=>!l.is_demo);
    const ids=new Set(stops.map(s=>s.id)), lineIds=new Set(lines.map(l=>l.id));
    data={stops,lines,links:dbData.links.filter(l=>ids.has(l.stop_id)&&lineIds.has(l.line_id)),times:dbData.times.filter(l=>ids.has(l.stop_id)&&lineIds.has(l.line_id))};
  }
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
  const osmCacheKey='navi-osm-ijui-v1';
  function readOsmCache(){
    try{const cached=JSON.parse(localStorage.getItem(osmCacheKey)||'null');if(cached&&Array.isArray(cached.payload?.elements)){osmStops=parseOsm(cached.payload);osmStatus='osmCached';mergeData();return Date.now()-cached.at<7*86400000;}}catch{}
    return false;
  }
  async function loadOsm(){
    if(osmLoading||Date.now()-lastOsmRequest<60000)return;
    osmLoading=true;osmAttempted=true;lastOsmRequest=Date.now();osmStatus='osmLoading';updateOsmStatus();
    const bbox='-28.428,-53.965,-28.35,-53.867';
    // Uma consulta pequena, fixa na cidade; jamais utiliza a localização do usuário.
    const query='[out:json][timeout:20];(nwr["highway"="bus_stop"]('+bbox+');nwr["public_transport"="platform"]["bus"="yes"]('+bbox+');nwr["amenity"="bus_station"]('+bbox+'););out center;';
    const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),28000);
    try{
      const url=new URL(config.overpassUrl);url.searchParams.set('data',query);
      const response=await fetch(url,{signal:controller.signal,credentials:'omit'});
      if(!response.ok)throw new Error('Overpass');
      const payload=await response.json();if(!Array.isArray(payload.elements)||payload.remark)throw new Error('Incomplete Overpass result');
      osmStops=parseOsm(payload);osmStatus=osmStops.length?'osmLoaded':'osmEmpty';
      try{localStorage.setItem(osmCacheKey,JSON.stringify({at:Date.now(),payload}));}catch{}
      mergeData();if(active)render();
    }catch{osmStatus=osmStops.length?'osmCachedError':'osmError';}
    finally{clearTimeout(timeout);osmLoading=false;updateOsmStatus();setTimeout(updateOsmStatus,60000);}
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
      const option=el('option','',line.code+' — '+line.name+(line.is_demo?' ('+t('exampleTag')+')':''));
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
    if(selected!==id)clearRoute(false);
    selected=id; render();
    const stop=stopById(id);
    if (map && stop && isInBounds(stop.latitude,stop.longitude)) { map.panTo([stop.latitude,stop.longitude],{animate:true}); }
    if (fromMap) requestAnimationFrame(()=>$('stop-detail').scrollIntoView({behavior:'smooth',block:'nearest'}));
  }
  function closeDetail() {
    clearRoute(false);selected=null; render();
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
    if(['osm','terminal','planned'].includes(stop.verification_status))detail.append(el('p','detail-notice',t('confirmStop')));
    detail.append(buildRouteControls());
    const relevant=findLines(stop).filter(l=>!filter.value||filter.value===l.id);
    detail.append(el('p','detail-notice',t(isSample(stop)?'demoSchedule':'realSchedule')));
    if (!relevant.length) detail.append(el('p','schedule-empty',t('noLines')));
    for (const line of relevant) {
      const block=el('div','schedule-block'), heading=el('div','schedule-heading'), badge=el('span','line-badge',line.code); badge.style.backgroundColor=safeColor(line.color);
      heading.append(badge,el('span','',line.name+(line.is_demo?' · '+t('exampleTag'):''))); block.append(heading);
      const slots=[...new Set(data.times.filter(slot=>slot.stop_id===stop.id && slot.line_id===line.id && (slot.day_type==='daily'||slot.day_type===day.value)).map(slot=>String(slot.departure_time).slice(0,5)))].sort();
      if (slots.length) { const timesEl=el('div','schedule-times'); slots.forEach(slot=>timesEl.append(el('span','time-tag',slot))); block.append(timesEl); }
      else block.append(el('p','schedule-empty',t('noSchedules')));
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
      const marker=L.marker([stop.latitude,stop.longitude],{icon:divIcon,title:stopLabel(stop),alt:stopLabel(stop),keyboard:true,zIndexOffset:stop.id===selected?500:0});
      const tooltip=el('span','',stop.name+' · '+t(statusKey(stop)));
      marker.bindTooltip(tooltip,{direction:'top',offset:[0,-17]});
      marker.on('click',()=>{if(!choosingOrigin)selectStop(stop.id,true);});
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
      map=L.map('city-map',{zoomControl:false,maxBounds:bounds,maxBoundsViscosity:1,minZoom:13,maxZoom:19,worldCopyJump:false}).setView(center,initialZoom);
      const tiles=L.tileLayer(config.mapTiles||'https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:config.mapAttribution||'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'});
      tiles.on('loading',()=>{tileErrors=0;});
      tiles.on('tileerror',()=>{tileErrors++;$('tile-message').hidden=false;});
      tiles.on('load',()=>{$('tile-message').hidden=tileErrors===0;});
      tiles.addTo(map); markers=L.layerGroup().addTo(map);
      map.attributionControl.addAttribution('<a href="https://www.openstreetmap.org/fixthemap">Corrigir mapa / Fix map</a>');
      map.on('click',event=>{
        if(!choosingOrigin)return;
        const {lat,lng}=event.latlng;if(!isInBounds(lat,lng))return;
        choosingOrigin=false;manualPosition=[lat,lng];$('city-map').classList.remove('choose-origin');
        if(originMarker)originMarker.remove();
        originMarker=L.circleMarker(manualPosition,{radius:8,color:'#fff',weight:3,fillColor:'#7051c7',fillOpacity:1,interactive:false}).addTo(map);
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
          readTable(currentClient,'bus_lines','id,code,name,color,is_demo',['id']),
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
  day.value=todayType();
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
      if(!locationAccuracy)locationAccuracy=L.circle(gpsPosition,{radius:accuracy,color:'#238df4',weight:1,fillOpacity:.12,interactive:false}).addTo(map);
      else locationAccuracy.setLatLng(gpsPosition).setRadius(accuracy);
      if(!locationMarker)locationMarker=L.circleMarker(gpsPosition,{radius:8,color:'#fff',weight:3,fillColor:'#238df4',fillOpacity:1,interactive:false}).addTo(map);
      else locationMarker.setLatLng(gpsPosition);
      locationMarker.bringToFront();
      if(first&&!choosingOrigin&&!routeResult&&!manualPosition)map.setView(gpsPosition,16);
      showLocationMessage('locationLive');updateRouteUI();
      if(first)renderDetail();
    },error=>{
      if(!active||token!==geoToken)return;
      if(error.code===1){stopTracking('locationDenied');renderDetail();}
      else {gpsPosition=null;if(locationMarker)locationMarker.remove();if(locationAccuracy)locationAccuracy.remove();locationMarker=locationAccuracy=null;showLocationMessage('locationWaiting');updateRouteUI();renderDetail();}
    },{enableHighAccuracy:true,timeout:15000,maximumAge:5000});
    updateLocateButton();
  }
  $('locate-me').addEventListener('click',()=>{if(watchId!==null){stopTracking('locationStopped');renderDetail();}else startTracking();});
  function routeOrigin(){return manualPosition||gpsPosition;}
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
    $('route-recalculate').hidden=!routeStatus||!selected||!routeOrigin()||routeStatus==='routing'||choosingOrigin;
  }
  function clearRoute(resetOrigin=false){
    routeVersion++;routeAbort?.abort();routeAbort=null;
    if(routeLayer)routeLayer.remove();routeLayer=null;routeResult=null;routeStatus=null;
    choosingOrigin=false;$('city-map').classList.remove('choose-origin');
    if(resetOrigin){manualPosition=null;if(originMarker)originMarker.remove();originMarker=null;routeConsent=false;}
    updateRouteUI();
  }
  function chooseManualOrigin(){
    if(!map)return;
    clearRoute(true);choosingOrigin=true;routeStatus='chooseOrigin';$('city-map').classList.add('choose-origin');
    if(mobileQuery.matches)setPanel(false);updateRouteUI();
  }
  function useGpsOrigin(){
    clearRoute(true);if(!gpsPosition)startTracking();renderDetail();
  }
  function buildRouteControls(){
    const block=el('div','route-controls');
    const origin=routeOrigin();
    block.append(el('p','route-origin-label',manualPosition?t('manualOrigin'):gpsPosition?t('gpsOrigin'):t('noOrigin')));
    const go=el('button','directions-link',t('walkDirections'));go.type='button';go.disabled=!map||!origin||routeStatus==='routing';
    go.addEventListener('click',calculateRoute);block.append(go);
    const buttons=el('div','origin-buttons');
    const gps=el('button','origin-button',t('useGps'));gps.type='button';gps.disabled=!map;gps.addEventListener('click',useGpsOrigin);buttons.append(gps);
    const manual=el('button','origin-button',t('chooseOnMap'));manual.type='button';manual.disabled=!map;manual.addEventListener('click',chooseManualOrigin);buttons.append(manual);block.append(buttons);
    block.append(el('p','route-privacy',t('routePrivacy')));
    const attribution=linkToSource('https://routing.openstreetmap.de/about.html',t('routeProvider'));if(attribution)block.append(attribution);
    return block;
  }
  async function calculateRoute(){
    const stop=stopById(selected), origin=routeOrigin();
    if(!map||!stop||!origin||!active||routeStatus==='routing')return;
    if(Date.now()-lastRouteRequest<1000)return;
    // Uma solicitação explícita do usuário; nunca enviar atualizações contínuas de GPS.
    if(!routeConsent){if(!window.confirm(t('routeConsent')))return;routeConsent=true;}
    clearRoute(false);
    const version=++routeVersion, controller=new AbortController();routeAbort=controller;lastRouteRequest=Date.now();
    routeStatus='routing';updateRouteUI();renderDetail();
    const timeout=setTimeout(()=>controller.abort(),20000);
    try{
      const coord=point=>point[1].toFixed(6)+','+point[0].toFixed(6);
      const url=config.routingUrl.replace(/\/$/,'')+'/'+coord(origin)+';'+coord([stop.latitude,stop.longitude])+'?overview=full&geometries=geojson&steps=false&alternatives=false&radiuses=100;100';
      const response=await fetch(url,{signal:controller.signal,credentials:'omit'});
      if(!response.ok)throw new Error('Routing HTTP '+response.status);
      const result=await response.json(), route=result.routes?.[0];
      if(version!==routeVersion||!active)return;
      if(result.code!=='Ok'||!route||route.geometry?.type!=='LineString'||!Array.isArray(route.geometry.coordinates)||route.geometry.coordinates.length<2||!Number.isFinite(route.distance)||!Number.isFinite(route.duration)){routeStatus='noRoute';return;}
      const points=route.geometry.coordinates.map(p=>[p[1],p[0]]);
      if(points.some(p=>!Number.isFinite(p[0])||!Number.isFinite(p[1])))throw new Error('Bad geometry');
      routeLayer=L.layerGroup([L.polyline(points,{color:'#fff',weight:9,opacity:.95,interactive:false}),L.polyline(points,{color:'#175ed1',weight:5,opacity:.95,interactive:false})]).addTo(map);
      map.attributionControl.addAttribution('Rotas: <a href="https://routing.openstreetmap.de/about.html">OSRM / FOSSGIS</a>');
      routeResult={distance:route.distance,duration:route.duration};routeStatus='routeReady';
      if(locationMarker)locationMarker.bringToFront();
      if(mobileQuery.matches)setPanel(false);
      requestAnimationFrame(()=>{
        if(version!==routeVersion||!map)return;
        map.invalidateSize({pan:false});
        const left=mobileQuery.matches?24:panelOpen?Math.min(panel.offsetWidth+42,Math.max(24,$('city-map').clientWidth-180)):24;
        map.fitBounds(L.latLngBounds([...points,origin,[stop.latitude,stop.longitude]]),{paddingTopLeft:[left,Math.min(120,$('city-map').clientHeight/4)],paddingBottomRight:[65,Math.min(120,$('city-map').clientHeight/4)],maxZoom:17});
      });
    }catch{if(version===routeVersion&&active)routeStatus='routeError';}
    finally{clearTimeout(timeout);if(version===routeVersion){routeAbort=null;updateRouteUI();renderDetail();}}
  }
  $('route-clear').addEventListener('click',()=>{clearRoute(true);renderDetail();});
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
      active=false;stopTracking();clearRoute(true);
      if(reset){selected=null;search.value='';filter.value='';day.value=todayType();loadVersion++;loading=false;loaded=false;currentClient=null;dbData={stops:[],lines:[],links:[],times:[]};source='local';mergeData();renderFilters();render();}
    },
    translate(){renderFilters();render();setPanel(panelOpen);}
  };
})();
