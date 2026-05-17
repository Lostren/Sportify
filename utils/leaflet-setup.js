// ============================================================
//  LEAFLET SETUP - Configuração do Leaflet com tema escuro
// ============================================================

const LeafletSetup = (() => {
  const DARK_TILE_URL = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
  const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

  function getDarkTileLayer() {
    return L.tileLayer(DARK_TILE_URL, {
      attribution: ATTRIBUTION,
      maxZoom: 19
    });
  }

  function createMap(elementId, center, zoom = 14) {
    const map = L.map(elementId, {
      center: center,
      zoom: zoom,
      zoomControl: true,
      scrollWheelZoom: true,
      dragging: true,
      touchZoom: true
    });

    getDarkTileLayer().addTo(map);
    return map;
  }

  function createStaticMap(elementId, center, zoom = 15) {
    const map = L.map(elementId, {
      center: center,
      zoom: zoom,
      zoomControl: false,
      scrollWheelZoom: false,
      dragging: false,
      touchZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false
    });

    getDarkTileLayer().addTo(map);
    return map;
  }

  function createUserMarker(lat, lng) {
    return L.divIcon({
      className: 'user-marker',
      html: '<div class="marker-user"></div>',
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });
  }

  function createLocationMarker(lat, lng) {
    return L.divIcon({
      className: 'location-marker',
      html: '<div class="marker-location"></div>',
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });
  }

  function createHighlightedMarker(lat, lng) {
    return L.divIcon({
      className: 'highlighted-marker',
      html: '<div class="marker-highlighted"></div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
  }

  function fitBounds(map, points, padding = 50) {
    if (!points || points.length === 0) return;

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [padding, padding] });
  }

  return {
    createMap,
    createStaticMap,
    createUserMarker,
    createLocationMarker,
    createHighlightedMarker,
    fitBounds,
    getDarkTileLayer
  };
})();

if (typeof window !== 'undefined') {
  window.LeafletSetup = LeafletSetup;
}