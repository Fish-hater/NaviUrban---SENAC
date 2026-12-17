(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const config = window.APP_CONFIG;
  // Região urbana aproximada, não é um limite administrativo oficial.
  const center = [-28.38778, -53.91472];
  const bounds = [[-28.428, -53.965], [-28.35, -53.867]];
  const initialZoom = 14;
  const cityView = [[-28.408,-53.935],[-28.370,-53.895]];
  const t = key => window.TRANSLATIONS[document.documentElement.lang]?.[key] || window.TRANSLATIONS['pt-BR'][key] || key;
  const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  const el = (tag, cls, content) => { const node = document.createElement(tag); if (cls) node.className = cls; if (content !== undefined) node.textContent = content; return node; };
  const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const isInBounds = (lat, lng) => lat >= bounds[0][0] && lat <= bounds[1][0] && lng >= bounds[0][1] && lng <= bounds[1][1];
  let data = window.NAVI_DEMO, map, markers, locationMarker = null, locationAccuracy = null, locationMessage = null;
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
      return (!lineId || lines.some(line => line.id === lineId)) && (!query || normalize([stop.id,stop.name,...lines.flatMap(l => [l.code,l.name])].join(' ')).includes(query));
    });
  };
  const stopLabel = stop => [stop.id, stop.name].join(' · ');
  function updateStatus() {
    let key = loading ? 'dataLoading' : source === 'remote' ? 'dataRemote' : source === 'fallback' ? 'dataFallback' : 'dataLocal';
    $('data-label').dataset.i18n=key; $('data-label').textContent=t(key);
    $('data-indicator').classList.toggle('connected', source === 'remote' && !loading);
    $('reload-data').disabled=loading;
    const sampleCount=data.stops.filter(isSample).length;
    key=source === 'fallback' ? 'fallbackNotice' : sampleCount === 0 && source === 'remote' ? 'dataNotice' : sampleCount > 0 && sampleCount < data.stops.length ? 'mixedNotice' : 'sampleNotice';
    $('notice-text').dataset.i18n=key; $('notice-text').textContent=t(key);
    $('map-notice').classList.toggle('connected', key==='dataNotice');
    $('map-demo-tag').hidden=sampleCount===0 && source==='remote';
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
    selected=id; render();
    const stop=stopById(id);
    if (map && stop && isInBounds(stop.latitude,stop.longitude)) { map.panTo([stop.latitude,stop.longitude],{animate:true}); }
    if (fromMap) requestAnimationFrame(()=>$('stop-detail').scrollIntoView({behavior:'smooth',block:'nearest'}));
  }
  function closeDetail() {
    selected=null; render();
  }
  function renderDetail() {
    const detail=$('stop-detail'), stop=stopById(selected);
    detail.hidden=!stop; detail.replaceChildren();
    if (!stop) return;
    const head=el('div','detail-head'), titleBox=el('div');
    titleBox.append(el('small','',stop.id+(isSample(stop)?' · '+t('exampleTag'):'')),el('h3','',stop.name));
    const close=el('button','icon-button'); close.type='button'; close.innerHTML=icon('close'); close.setAttribute('aria-label',t('closeDetail')); close.addEventListener('click',closeDetail); head.append(titleBox,close); detail.append(head);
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
    const go=el('a','directions-link'); go.href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(stop.latitude+','+stop.longitude)+'&travelmode=walking'; go.target='_blank'; go.rel='noopener noreferrer'; go.append(el('span','',t(isSample(stop)?'exampleDirections':'walkDirections'))); const arrow=el('span'); arrow.innerHTML=icon('external'); go.append(arrow); detail.append(go);
  }
  function renderList(stops) {
    const list=$('stop-list'); list.replaceChildren();
    $('stop-count').textContent=String(stops.length);
    $('empty-stops').hidden=stops.length>0;
    for(const stop of stops) {
      const row=el('li'), button=el('button','stop-card');
      button.type='button'; button.dataset.stopId=stop.id; button.setAttribute('aria-pressed',String(selected===stop.id));
      const mark=el('span','stop-card-icon'); mark.innerHTML=icon('bus');
      const copy=el('span','stop-card-copy'), lines=findLines(stop);
      copy.append(el('strong','',stop.name),el('small','',stop.id+' · '+(lines.map(l=>l.code).join(', ')||t('noLines'))+(isSample(stop)?' · '+t('exampleTag'):'')));
      button.append(mark,copy); const arrow=el('span'); arrow.innerHTML=icon('chevron'); arrow.style.transform='rotate(-90deg)'; button.append(arrow); button.addEventListener('click',()=>{selectStop(stop.id); $('stop-detail').scrollIntoView({block:'nearest'});});
      row.append(button); list.append(row);
    }
  }
  function renderMarkers(stops) {
    if(!map || !markers) return;
    markers.clearLayers();
    for (const stop of stops) {
      if (!isInBounds(stop.latitude,stop.longitude)) continue;
      const divIcon=L.divIcon({className:'bus-map-icon',html:'<span class="bus-marker'+(stop.id===selected?' selected':'')+'">'+icon('bus')+'</span>',iconSize:[34,34],iconAnchor:[17,17]});
      const marker=L.marker([stop.latitude,stop.longitude],{icon:divIcon,title:stopLabel(stop),alt:stopLabel(stop),keyboard:true,zIndexOffset:stop.id===selected?500:0});
      const tooltip=el('span','',stop.name+(isSample(stop)?' · '+t('exampleTag'):''));
      marker.bindTooltip(tooltip,{direction:'top',offset:[0,-17]});
      marker.on('click',()=>selectStop(stop.id,true));
      marker.addTo(markers);
    }
  }
  function render() {
    const stops=visibleStops();
    if(selected && !stops.some(stop=>stop.id===selected)) selected=null;
    updateStatus(); renderDetail(); renderList(stops); renderMarkers(stops);
    showLocationMessage(locationMessage);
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
          readTable(currentClient,'bus_stops','id,name,latitude,longitude,is_demo',['id']),
          readTable(currentClient,'bus_lines','id,code,name,color,is_demo',['id']),
          readTable(currentClient,'line_stops','line_id,stop_id,position',['line_id','position']),
          readTable(currentClient,'stop_times','line_id,stop_id,day_type,departure_time',['line_id','stop_id','day_type','departure_time'])
        ]);
        if(version!==loadVersion) return;
        data={stops:stops.filter(s=>Number.isFinite(s.latitude)&&Number.isFinite(s.longitude)&&isInBounds(s.latitude,s.longitude)),lines,links,times}; source='remote';
      } else { data=window.NAVI_DEMO; source=configured?'fallback':'local'; }
    } catch {
      if(version!==loadVersion) return;
      data=window.NAVI_DEMO; source='fallback';
    } finally {
      if(version===loadVersion) { loading=false;loaded=true;renderFilters();render(); }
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
  let geoToken=0;
  $('locate-me').addEventListener('click',()=>{
    if(!map||!navigator.geolocation){showLocationMessage('locationError');return;}
    const token=++geoToken;showLocationMessage('locating');
    navigator.geolocation.getCurrentPosition(position=>{
      if(!active||token!==geoToken||!map)return;
      const {latitude,longitude,accuracy}=position.coords;
      if(!isInBounds(latitude,longitude)){showLocationMessage('locationOutside');return;}
      if(locationMarker)map.removeLayer(locationMarker);
      if(locationAccuracy)map.removeLayer(locationAccuracy);
      locationAccuracy=L.circle([latitude,longitude],{radius:accuracy,color:'#238df4',weight:1,fillOpacity:.12,interactive:false}).addTo(map);
      locationMarker=L.circleMarker([latitude,longitude],{radius:7,color:'#fff',weight:3,fillColor:'#238df4',fillOpacity:1,interactive:false}).addTo(map);
      map.setView([latitude,longitude],16);showLocationMessage('locationFound');
    },()=>{if(active&&token===geoToken)showLocationMessage('locationError');},{enableHighAccuracy:false,timeout:10000,maximumAge:30000});
  });
  window.NaviUrbanMap={
    show(client,isConfigured){
      const wasActive=active;active=true;if(!wasActive&&!loaded)setPanel(!mobileQuery.matches);const switched=currentClient!==client||configured!==isConfigured;
      currentClient=client;configured=isConfigured;
      if(switched){loadVersion++;loading=false;loaded=false;}
      if(!loaded&&!loading){renderFilters();render();loadData();}
      ensureMap();
    },
    hide(reset=false){
      active=false;
      if(reset){geoToken++;if(locationMarker&&map)map.removeLayer(locationMarker);if(locationAccuracy&&map)map.removeLayer(locationAccuracy);locationMarker=null;locationAccuracy=null;showLocationMessage(null);selected=null;search.value='';filter.value='';day.value=todayType();loadVersion++;loading=false;loaded=false;currentClient=null;data=window.NAVI_DEMO;source='local';renderFilters();render();}
    },
    translate(){renderFilters();render();setPanel(panelOpen);}
  };
})();
