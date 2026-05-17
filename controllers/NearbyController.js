// ============================================================
//  NEARBY CONTROLLER - Locais Próximos (EXPLORE)
// ============================================================

const NearbyController = (() => {
  let currentSportKey = null;
  let currentRadius = 5000;
  let userLocation = null;
  let allLocations = [];

  const RADIUS_OPTIONS = [
    { value: 1000, label: '1km' },
    { value: 2000, label: '2km' },
    { value: 5000, label: '5km' },
    { value: 10000, label: '10km' },
    { value: 15000, label: '15km' }
  ];

  async function getUserLocation() {
    try {
      const session = await supabaseApp.auth.getSession();
      if (!session?.data?.session?.user) {
        return getDefaultLocation();
      }

      const userId = session.data.session.user.id;

      const { data: profile } = await supabaseApp
        .from('profiles')
        .select('address_id')
        .eq('id', userId)
        .single();

      if (profile?.address_id) {
        const { data: address } = await supabaseApp
          .from('addresses')
          .select('latitude, longitude, city_id, neighborhood')
          .eq('id', profile.address_id)
          .single();

        if (address?.latitude && address?.longitude) {
          return { 
            lat: address.latitude, 
            lng: address.longitude, 
            cityId: address.city_id,
            neighborhood: address.neighborhood 
          };
        }
      }

      return getDefaultLocation();
    } catch (err) {
      console.error('Erro ao buscar localização:', err);
      return getDefaultLocation();
    }
  }

  function getDefaultLocation() {
    return { lat: -20.3155, lng: -40.3128, cityId: null, neighborhood: null };
  }

  async function fetchNearbyLocations(sportKey, lat, lng, radius) {
    try {
      // TEMP DEMO FALLBACK: CrossFit uses musculacao results. Remove after real CrossFit import/classification.
      const effectiveSportKey = sportKey === 'crossfit' ? 'musculacao' : sportKey;

      const { data, error } = await supabaseApp.rpc('get_nearby_locations', {
        p_sport_key: effectiveSportKey,
        p_lat: lat,
        p_lng: lng,
        p_radius_meters: radius
      });

      if (error) {
        console.error('Erro ao buscar locais:', error);
        return [];
      }

      return data || [];
    } catch (err) {
      console.error('Erro RPC:', err);
      return [];
    }
  }

  async function loadLocations() {
    if (!currentSportKey || !userLocation) return [];

    const locations = await fetchNearbyLocations(
      currentSportKey, 
      userLocation.lat, 
      userLocation.lng, 
      currentRadius
    );

    allLocations = locations;
    return locations;
  }

  async function render() {
    const params = new URLSearchParams(window.location.search);
    currentSportKey = params.get('sport') || 'futebol';

    const sport = SPORTS[currentSportKey];
    if (!sport) {
      currentSportKey = 'futebol';
    }

    userLocation = await getUserLocation();

    const locations = await loadLocations();

    const container = document.getElementById('nearby-container');
    if (!container) return;

    const radiusLabel = RADIUS_OPTIONS.find(r => r.value === currentRadius)?.label || '5km';

    container.innerHTML = `
      <div class="explore-header">
        <div class="explore-nav">
          <button class="btn-back" onclick="window.history.back()">← Voltar</button>
          <button class="btn-profile-nav" onclick="AppController.goTo('profile')">👤 Perfil</button>
        </div>
        
        <div class="explore-title">
          <h1>EXPLORE</h1>
          <p>Encontre esportes e locais perto de você</p>
        </div>

        <div class="explore-filters">
          <div class="filter-group">
            <label>Esporte:</label>
            <select id="sport-select" onchange="NearbyController.onSportChange(this.value)">
              ${Object.entries(SPORTS).map(([key, s]) => `
                <option value="${key}" ${key === currentSportKey ? 'selected' : ''}>
                  ${s.emoji} ${s.name}
                </option>
              `).join('')}
            </select>
          </div>
          <div class="filter-group">
            <label>Raio:</label>
            <select id="radius-select" onchange="NearbyController.onRadiusChange(this.value)">
              ${RADIUS_OPTIONS.map(r => `
                <option value="${r.value}" ${r.value === currentRadius ? 'selected' : ''}>
                  ${r.label}
                </option>
              `).join('')}
            </select>
          </div>
        </div>

        <div class="explore-count">
          ${locations.length} locais encontrados${currentRadius !== 5000 ? ` num raio de ${radiusLabel}` : ''}
        </div>
      </div>

      <div class="explore-list">
        ${locations.length === 0 ? `
          <div class="explore-empty">
            <p>Nenhum local encontrado.</p>
            <p>Que tal tentar outro esporte ou raio?</p>
          </div>
        ` : locations.map(loc => renderCard(loc)).join('')}
      </div>
    `;

    setTimeout(() => renderMiniMaps(), 100);
  }

function renderCard(loc) {
    const distance = formatDistance(loc.distance_meters);
    const addressLine = formatAddress(loc.address, loc.city_name);
    
    return `
      <div class="explore-card">
        <div class="explore-card-map" onclick="NearbyController.openMapModal('${loc.id}')">
          <div id="mini-map-${loc.id}" class="mini-map-container" data-lat="${loc.latitude}" data-lng="${loc.longitude}"></div>
          <div class="map-preview-overlay">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="#B7EC02"/>
            </svg>
          </div>
        </div>
        <div class="explore-card-body">
          <div class="explore-card-text-col">
            <span class="explore-card-name">${escapeHtml(loc.name)}</span>
            ${addressLine || distance ? `
              <div class="explore-card-address-row">
                ${addressLine ? `<span class="explore-card-address">${escapeHtml(addressLine)}</span>` : ''}
                ${addressLine && distance ? `<span class="separator">•</span>` : ''}
                ${distance ? `
                  <div class="explore-card-dist-wrapper">
                    <svg width="9" height="14" viewBox="0 0 9 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M1.53 13.5209C0.76 13.201 0.375 12.7872 0.375 12.2796C0.375 12.0384 0.485 11.8074 0.705 11.5866C0.9245 11.3657 1.2255 11.178 1.608 11.0234L2.19825 11.543C1.98975 11.6244 1.774 11.7325 1.551 11.8673C1.3285 12.0021 1.18925 12.1346 1.13325 12.2648C1.21925 12.5225 1.58225 12.7465 2.22225 12.9368C2.86225 13.1271 3.6215 13.2222 4.5 13.2222C5.3685 13.2222 6.126 13.1271 6.7725 12.9368C7.419 12.7465 7.785 12.5225 7.8705 12.2648C7.8315 12.1315 7.68775 11.9975 7.43925 11.8627C7.19075 11.7279 6.95625 11.6197 6.73575 11.5383L7.32075 11.0149C7.73825 11.1725 8.06 11.3618 8.286 11.5827C8.512 11.803 8.625 12.0353 8.625 12.2796C8.625 12.7877 8.24 13.2015 7.47 13.5209C6.7 13.8403 5.71 14 4.5 14C3.29 14 2.3 13.8403 1.53 13.5209ZM4.51875 10.6944C5.76575 9.68852 6.6995 8.70411 7.32 7.74122C7.9405 6.77833 8.2505 5.83204 8.25 4.90233C8.25 3.5407 7.846 2.51274 7.038 1.81844C6.231 1.12467 5.385 0.777778 4.5 0.777778C3.625 0.777778 2.78125 1.12493 1.96875 1.81922C1.15625 2.51352 0.75 3.54148 0.75 4.90311C0.75 5.8017 1.05875 6.7283 1.67625 7.68289C2.29325 8.63748 3.24075 9.64133 4.51875 10.6944ZM4.5 11.6667C2.9875 10.4782 1.8595 9.32348 1.116 8.20244C0.372 7.08193 0 5.98215 0 4.90311C0 4.09267 0.13525 3.38281 0.40575 2.77356C0.67675 2.16481 1.0285 1.65459 1.461 1.24289C1.8935 0.831185 2.37675 0.521111 2.91075 0.312667C3.44475 0.104222 3.9745 0 4.5 0C5.0255 0 5.5555 0.104222 6.09 0.312667C6.6235 0.521111 7.1065 0.831185 7.539 1.24289C7.9715 1.65459 8.32325 2.16481 8.59425 2.77356C8.86525 3.3823 9.0005 4.09215 9 4.90311C9 5.98163 8.62825 7.08141 7.88475 8.20244C7.14125 9.32348 6.013 10.4782 4.5 11.6667ZM4.5 6.05811C4.8355 6.05811 5.12125 5.93807 5.35725 5.698C5.59325 5.45793 5.71125 5.159 5.71125 4.80122C5.71125 4.4533 5.59325 4.15696 5.35725 3.91222C5.12125 3.66748 4.8355 3.54511 4.5 3.54511C4.174 3.54511 3.8905 3.66748 3.6495 3.91222C3.4085 4.15696 3.28825 4.4533 3.28875 4.80122C3.28875 5.159 3.409 5.45793 3.6495 5.698C3.89 5.93807 4.1735 6.05863 4.5 6.05811Z" fill="#B7EC02"/>
                    </svg>
                    <span class="explore-card-dist">${distance}</span>
                  </div>
                ` : ''}
              </div>
            ` : ''}
          </div>
          <span class="explore-card-arrow">
              <svg width="10.4" height="10" viewBox="0 0 9 9" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M7.45125 0.665177L4.06362 4.05385M4.05876 4.05871L0.380705 7.73677M0.375057 0.375004L6.75583 0.375135C7.01447 0.375157 7.2625 0.477909 7.44539 0.660792C7.62827 0.843675 7.73102 1.09171 7.73104 1.35035L7.73117 7.73112" stroke="#B7EC02" stroke-width="0.75" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
        </div>
      </div>
    `;
  }

  function openMapModal(selectedLocId) {
    const selectedLocation = selectedLocId ? allLocations.find(l => l.id === selectedLocId) : null;
    if (typeof MapModalController !== 'undefined') {
      MapModalController.open(allLocations, userLocation, currentSportKey, currentRadius, selectedLocation);
    }
  }

  function renderMiniMaps() {
    setTimeout(() => {
      document.querySelectorAll('.mini-map-container').forEach(container => {
        const lat = parseFloat(container.dataset.lat);
        const lng = parseFloat(container.dataset.lng);
        
        if (!isNaN(lat) && !isNaN(lng)) {
          try {
            const miniMap = LeafletSetup.createStaticMap(container.id, [lat, lng], 15);
            const marker = LeafletSetup.createLocationMarker(lat, lng);
            L.marker([lat, lng], { icon: marker }).addTo(miniMap);
          } catch (e) {
            console.error('Error creating mini map:', e);
          }
        }
      });
    }, 100);
  }

  function formatAddress(address, cityName) {
    if (!address && !cityName) return '';
    if (address && cityName) return `${address} • ${cityName}`;
    return address || cityName || '';
  }

  async function onSportChange(sportKey) {
    currentSportKey = sportKey;
    const locations = await loadLocations();
    updateList(locations);
  }

  async function onRadiusChange(radius) {
    currentRadius = parseInt(radius);
    const locations = await loadLocations();
    updateList(locations);
  }

  function updateList(locations) {
    const listContainer = document.querySelector('.explore-list');
    if (!listContainer) return;

    const countContainer = document.querySelector('.explore-count');
    const radiusLabel = RADIUS_OPTIONS.find(r => r.value === currentRadius)?.label || '5km';

    if (countContainer) {
      countContainer.textContent = `${locations.length} locais encontrados${currentRadius !== 5000 ? ` num raio de ${radiusLabel}` : ''}`;
    }

    if (locations.length === 0) {
      listContainer.innerHTML = `
        <div class="explore-empty">
          <p>Nenhum local encontrado.</p>
          <p>Que tal tentar outro esporte ou raio?</p>
        </div>
      `;
    } else {
      listContainer.innerHTML = locations.map(loc => renderCard(loc)).join('');
    }

    setTimeout(() => renderMiniMaps(), 100);
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function formatDistance(meters) {
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
  }

  return { render, onSportChange, onRadiusChange, openMapModal, renderMiniMaps };
})();

if (typeof window !== 'undefined') {
  window.NearbyController = NearbyController;
}