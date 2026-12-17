// Project URL da API (não o endereço do dashboard) e chave pública.
// Nunca coloque uma chave secret/service_role ou senha do banco aqui.
window.APP_CONFIG = {
  supabaseUrl: 'https://lilrssdtdltfrfhunauh.supabase.co',
  supabaseKey: 'sb_publishable_44CDttusJ113DtqqAnBLVQ_P_bSqff7',
  // Serviços públicos para protótipo acadêmico; sem chave Google.
  routingUrl: 'https://routing.openstreetmap.de/routed-foot/route/v1/driving',
  overpassUrl: 'https://overpass-api.de/api/interpreter',
  overpassFallback: 'https://overpass.private.coffee/api/interpreter',
  valhallaUrl: 'https://valhalla1.openstreetmap.de/route',
  routingClientId: 'fish-hater.github.io/NaviUrban---SENAC',
  mapTiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  mapAttribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
};
