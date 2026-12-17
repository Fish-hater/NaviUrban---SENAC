// Smoke test: estado e integração simulados; requer Node.js, sem internet.
const vm=require('vm'),fs=require('fs'),assert=require('assert'),path=require('path');
const base=path.resolve(__dirname,'..'),nodes={},requests=[],layerRecords=[];let callback,watchError,clears=0,watches=0,polylinePoints=[],mapEvents={},failOsrm=false;
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.value='';this.textContent='';this.hidden=false;this.classList={toggle(){},add(){},remove(){}};this.listeners={};this.offsetWidth=350;this.clientWidth=1200;this.clientHeight=700;}
 setAttribute(k,v){this[k]=v;}addEventListener(type,fn){this.listeners[type]=fn;}append(...els){this.children.push(...els);}replaceChildren(...els){this.children=els;}scrollIntoView(){}click(){return this.listeners.click?.();}
}
const document={documentElement:{lang:'pt-BR'},getElementById:id=>nodes[id]??=new Element('div'),createElement:tag=>new Element(tag),head:new Element('head'),addEventListener(){}};
const layer=(params={})=>({params,...{addTo(){layerRecords.push(this);return this},remove(){this.removed=true},clearLayers(){},setLatLng(p){this.position=p;return this},setRadius(){return this},getElement(){return new Element('div')},bindTooltip(){},on(){}}});
const panes={},map={...layer(),invalidateSize(){},attributionControl:{addAttribution(){}},setView(){return this},fitBounds(){},panTo(){},panBy(){},createPane(id){panes[id]={style:{}}},getPane:id=>panes[id],on(type,cb){mapEvents[type]=cb},zoomIn(){},zoomOut(){}};
const L={map:()=>map,tileLayer:()=>layer(),layerGroup:()=>layer(),divIcon:o=>o,canvas:o=>o,marker:(p,o)=>layer({position:p,options:o}),circle:()=>layer(),polyline:(p,o)=>{polylinePoints=p;assert.equal(o.pane,'naviRoute');return layer(o)},latLngBounds:p=>p};
function encode(points){let last=[0,0],out='';for(const p of points){for(let i=0;i<2;i++){const v=Math.round(p[i]*1e6),d=v-last[i];last[i]=v;let n=d<0?~(d<<1):d<<1;while(n>=32){out+=String.fromCharCode((32|(n&31))+63);n>>=5;}out+=String.fromCharCode(n+63);}}return out;}
const context={console,document,window:null,L,URL,AbortController,Intl,Date,JSON,Number,Set,Map,navigator:{geolocation:{watchPosition(c,e){callback=c;watchError=e;watches++;return 0},clearWatch(id){assert.equal(id,0);clears++;}}},localStorage:{getItem(){return null},setItem(){}},matchMedia:()=>({matches:false,addEventListener(){}}),requestAnimationFrame:f=>f(),setTimeout:()=>0,clearTimeout(){},addEventListener(){},isSecureContext:true,confirm:()=>true,
 fetch:async(url)=>{url=String(url);requests.push(url);
 if(url.includes('overpass-api.de'))return {ok:false,status:429};
 if(url.includes('overpass.private.coffee'))return {ok:true,json:async()=>({elements:[{type:'node',id:42,lat:-28.388,lon:-53.914,tags:{highway:'bus_stop',name:'Teste OSM'}}]})};
 if(url.includes('valhalla'))return {ok:true,json:async()=>({trip:{legs:[{shape:encode([[-28.388,-53.914],[-28.389,-53.914],[-28.389,-53.913]])}],summary:{length:1.5,time:1100}}})};
 if(failOsrm)return {ok:false,status:503};
 return {ok:true,json:async()=>({code:'Ok',routes:[{distance:1500,duration:1100,geometry:{type:'LineString',coordinates:[[-53.914,-28.388],[-53.914,-28.389],[-53.913,-28.389]]}}]})};
 }};
context.window=context;vm.createContext(context);
for(const name of ['config','translations','stop-data','imported-stops','historical-data','mobility'])vm.runInContext(fs.readFileSync(base+'/js/'+name+'.js','utf8'),context,{filename:name});
const wait=()=>new Promise(resolve=>setImmediate(resolve));
const find=(node,text)=>{if(node.textContent===text)return node;for(const child of node.children){const result=find(child,text);if(result)return result;}};
(async()=>{
context.NaviUrbanMap.show(null,false);await wait();await wait();
const h=context.NAVI_HISTORICAL;
assert.equal(h.lines.length,5);assert.equal(h.stops.length,45);assert.equal(h.stops.filter(s=>s.latitude!==null).length,30);assert.equal(h.times.length,303);
assert.equal(new Set(h.times.map(t=>JSON.stringify(t))).size,h.times.length);
for(const l of h.links){assert(h.stops.some(s=>s.id===l.stop_id));assert(h.lines.some(s=>s.id===l.line_id));}
for(const t of h.times){assert.equal(t.day_type,'sunday');assert(h.links.some(l=>l.line_id===t.line_id&&l.stop_id===t.stop_id));assert(/^([01]\d|2[0-3]):[0-5]\d:00$/.test(t.departure_time));}
assert.equal(nodes['stop-count'].textContent,'47');assert.equal(nodes['day-filter'].value,'sunday');
assert(!layerRecords.some(l=>l.params?.position?.some(v=>v===null)));
assert(nodes['line-filter'].children.some(c=>c.value==='hist-gloria-cotrijui'));
nodes['line-filter'].value='hist-modelo-alvorada';nodes['line-filter'].listeners.change();
const brad=nodes['stop-list'].children.find(x=>find(x,'Parada do Bradesco (BRAD)')).children[0];brad.click();
assert(find(nodes['stop-detail'],'06:45'));assert(find(nodes['stop-detail'],'19:45'));assert(!find(nodes['stop-detail'],'07:00'));
assert(find(nodes['stop-detail'],'Como chegar à referência aproximada'));
assert(find(nodes['stop-detail'],'histórico'));
assert(!find(nodes['stop-detail'],context.TRANSLATIONS['pt-BR'].historyWarning));
assert(!find(nodes['stop-detail'],context.TRANSLATIONS['pt-BR'].routePrivacy));
nodes['day-filter'].value='weekday';nodes['day-filter'].listeners.change();
assert(find(nodes['stop-detail'],'Este arquivo só contém horários de domingo.'));assert(!find(nodes['stop-detail'],'06:45'));
nodes['day-filter'].value='sunday';nodes['day-filter'].listeners.change();
nodes['line-filter'].value='hist-herval-jardim';nodes['line-filter'].listeners.change();
const get2=nodes['stop-list'].children.find(x=>find(x,'Getúlio Vargas 2 (GET. V. 2)')).children[0];get2.click();assert(find(nodes['stop-detail'],'06:25'));assert(find(nodes['stop-detail'],'Local exato pendente de confirmação; trajeto indisponível.'));assert(!find(nodes['stop-detail'],'Como chegar a pé'));
nodes['line-filter'].value='';nodes['line-filter'].listeners.change();
assert(requests[0].includes('overpass-api.de'));assert(requests[1].includes('overpass.private.coffee'));
const card=nodes['stop-list'].children.find(x=>find(x,'Teste OSM')).children[0];card.click();
nodes['locate-me'].click();assert.equal(watches,1);callback({coords:{latitude:-28.388,longitude:-53.914,accuracy:12}});
assert(layerRecords.some(x=>x.params.options?.pane==='naviPosition'&&x.params.options.icon.html.includes('navi-position-dot')));
assert(nodes['location-message'].hidden);assert.equal(nodes['location-message'].textContent,'');assert.equal(nodes['locate-me']['aria-pressed'],'true');
assert(!find(nodes['stop-detail'],'Como chegar a pé').disabled);
await find(nodes['stop-detail'],'Como chegar a pé').click();await wait();
assert(requests[2].includes('routed-foot/route/v1/driving'));assert.equal(polylinePoints.length,3);
assert.equal(nodes['route-metrics'].textContent,'1,5 km · 18 min');
callback({coords:{latitude:-28.3885,longitude:-53.9145,accuracy:10}});assert.equal(requests.length,3);
nodes['locate-me'].click();assert.equal(clears,1);
assert(nodes['location-message'].hidden);assert.equal(nodes['location-message'].textContent,'');assert.equal(nodes['locate-me']['aria-pressed'],'false');
nodes['custom-destination'].click();mapEvents.click({latlng:{lat:-28.389,lng:-53.913}});
assert.equal(nodes['route-message'].textContent,'Destino definido. Escolha sua origem ou use o GPS.');
nodes['route-use-manual'].click();mapEvents.click({latlng:{lat:-28.388,lng:-53.914}});
assert(!nodes['route-recalculate'].hidden);
failOsrm=true;context.Date=class extends Date{static now(){return Date.now()+2000}};
await nodes['route-recalculate'].click();await wait();
assert(requests.some(x=>x.includes('valhalla1.')));assert.equal(polylinePoints.length,3);
assert.equal(nodes['route-metrics'].textContent,'1,5 km · 18 min');
context.NaviUrbanMap.hide(true);assert(nodes['route-box'].hidden);assert(nodes['location-message'].hidden);
console.log('PASS: avisos removidos do mapa, GPS silencioso ao ativar/desativar, 5 linhas, 45 referências, 303 horários, filtro domingo, referência sem coordenada; importação OSM alternativa, GPS HTML, desenho Canvas, origem/destino livres, OSRM, fallback Valhalla e encerramento.');
})().catch(e=>{console.error(e);process.exitCode=1});
