// ============================================================
//  MAP MODAL CONTROLLER - Modal full-screen com mapa
// ============================================================

const MapModalController = (() => {
  let map = null;
  let isOpen = false;

  function open(locations, userLocation, sportKey, radius, selectedLocation = null) {
    if (isOpen) return;

    const modal = document.getElementById('map-modal');
    if (!modal) {
      console.error('Map modal not found');
      return;
    }

    const sport = SPORTS[sportKey];
    const titleEl = document.getElementById('map-modal-title');
    const subtitleEl = document.getElementById('map-modal-subtitle');

    if (titleEl) {
      titleEl.textContent = sport ? `${sport.emoji} ${sport.name}` : 'Mapa';
    }
    if (subtitleEl) {
      const radiusKm = radius / 1000;
      subtitleEl.textContent = `${locations.length} locais num raio de ${radiusKm}km`;
    }

    modal.classList.remove('hidden');
    isOpen = true;

    setTimeout(() => {
      renderMap(locations, userLocation, selectedLocation);
    }, 50);
  }

  function close() {
    const modal = document.getElementById('map-modal');
    if (modal) {
      modal.classList.add('hidden');
    }

    if (map) {
      map.remove();
      map = null;
    }

    isOpen = false;
  }

  function renderMap(locations, userLocation, selectedLocation = null) {
    const mapContainer = document.getElementById('full-map');
    if (!mapContainer) return;

    if (map) {
      map.remove();
    }

    const defaultCenter = [-20.3155, -40.3128];
    const defaultZoom = 14;

    let center = defaultCenter;
    let zoom = defaultZoom;

    if (selectedLocation && selectedLocation.latitude && selectedLocation.longitude) {
      center = [selectedLocation.latitude, selectedLocation.longitude];
      zoom = 16;
    }

    map = LeafletSetup.createMap('full-map', center, zoom);

    const allPoints = [];

    if (userLocation && userLocation.lat && userLocation.lng) {
      const userLatLng = [userLocation.lat, userLocation.lng];
      allPoints.push(userLatLng);

      const userMarker = LeafletSetup.createUserMarker(userLocation.lat, userLocation.lng);
      L.marker(userLatLng, { icon: userMarker }).addTo(map)
        .bindPopup('Sua localização');
    }

    const selectedId = selectedLocation ? selectedLocation.id : null;

    locations.forEach(loc => {
      if (loc.latitude && loc.longitude) {
        const locLatLng = [loc.latitude, loc.longitude];
        const distance = loc.distance_meters ? formatDistance(loc.distance_meters) : '';
        const address = loc.address || loc.city_name || '';
        
        const isSelected = loc.id === selectedId;
        
        let popupContent = `<strong>${escapeHtml(loc.name)}</strong>`;
        if (address || distance) {
          popupContent += '<p>';
          if (address) popupContent += escapeHtml(address);
          if (address && distance) popupContent += ' • ';
          if (distance) popupContent += distance;
          popupContent += '</p>';
        }
        
        if (isSelected) {
          const highlightedMarker = LeafletSetup.createHighlightedMarker(loc.latitude, loc.longitude);
          L.marker(locLatLng, { icon: highlightedMarker }).addTo(map)
            .bindPopup(popupContent)
            .openPopup();
        } else {
          const marker = LeafletSetup.createLocationMarker(loc.latitude, loc.longitude);
          L.marker(locLatLng, { icon: marker }).addTo(map)
            .bindPopup(popupContent);
        }

        allPoints.push(locLatLng);
      }
    });

    if (!selectedLocation && allPoints.length > 0) {
      setTimeout(() => {
        LeafletSetup.fitBounds(map, allPoints, 50);
      }, 100);
    }
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function formatDistance(meters) {
    if (!meters) return '';
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
  }

  return {
    open,
    close,
    renderMap
  };
})();

if (typeof window !== 'undefined') {
  window.MapModalController = MapModalController;
}