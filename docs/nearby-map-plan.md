# Plano de Implementação: Mapa nos Cards (Nearby)

## Visão Geral do Produto

| Componente | Descrição |
|------------|-----------|
| **Preview no Card** | Thumbnail estático do mapa com pin verde claro |
| **Ao Clicar** | Modal full-screen com todos os pins e posição do usuário |
| **Sem custos** | Leaflet + OpenStreetMap (grátis) |

---

## Stack Técnica

| Recurso | Tecnologia |
|---------|------------|
| Biblioteca de mapas | Leaflet v1.9.x (CDN) |
| Provedor de mapas | OpenStreetMap (gratuito) |
| Tema visual | Dark mode com pins verdes |
| Posição do usuário | Latitude/Longitude do address no profile |

---

## Estrutura de Arquivos a Criar/Modificar

### Novos Arquivos

| Arquivo | Função |
|---------|--------|
| `views/map-modal.html` | Template do modal full-screen com mapa |
| `controllers/MapModalController.js` | Lógica do modal (abrir, fechar, renderizar pins) |
| `utils/leaflet-setup.js` | Utilitário para configurar Leaflet (tema dark, pins) |
| `styles/map-modal.css` | Estilos do modal full-screen |

### Arquivos a Modificar

| Arquivo | Mudança |
|---------|---------|
| `views/nearby.html` | Adicionar CDN do Leaflet |
| `controllers/NearbyController.js` | Adicionar preview do mapa nos cards |
| `styles/style.css` | Estilos do preview e do modal |
| `app.js` | Inicializar MapModalController quando necessário |

---

## Implementação por Etapa

### Etapa 1: Adicionar Leaflet ao Projeto

**Objetivo**: Disponibilizar a biblioteca no projeto

**Ação**:
- Adicionar no `views/nearby.html`:
  ```html
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  ```

---

### Etapa 2: Criar Utilitário de Configuração do Leaflet

**Arquivo**: `utils/leaflet-setup.js`

**Conteúdo**:
- Configurar tema dark (usar tiles escuros do OpenStreetMap)
- Definir ícones personalizados:
  - Pino do usuário: cor verde (#B7EC02)
  - Pino dos locais: verde claro (rgba(183, 236, 2, 0.5))
- Função para criar mapa com configurações padrão

**Funções a criar**:
```js
function createMap(elementId, center, zoom)
function createUserMarker(lat, lng)
function createLocationMarker(lat, lng)
function getDarkTileLayer()
```

---

### Etapa 3: Criar Preview Estático no Card

**Objetivo**: Mostrar thumbnail do mapa no card (não interativo)

**Modificar**: `NearbyController.js` - função `renderCard()`

**Implementação**:
- Usar Leaflet em modo não interativo (sem zoom, sem scroll)
- `scrollWheelZoom: false`
- `dragging: false`
- `zoomControl: false`
- `touchZoom: false`
- Tamanho: 100% width, aspect-ratio manter

**HTML do preview**:
```html
<div class="explore-card-map-preview" onclick="MapModalController.open()">
  <div id="mini-map-${loc.id}"></div>
</div>
```

**CSS**:
```css
.explore-card-map-preview {
  width: 100%;
  aspect-ratio: 392 / 216;
  cursor: pointer;
  border-radius: 16px 16px 0 0;
  overflow: hidden;
}
```

---

### Etapa 4: Criar Modal Full-Screen

**Arquivo**: `views/map-modal.html`

**Estrutura**:
```html
<div id="map-modal" class="map-modal hidden">
  <div class="map-modal-header">
    <button class="map-modal-close" onclick="MapModalController.close()">✕</button>
    <h2>Mapa - ${esporte}</h2>
  </div>
  <div id="full-map"></div>
</div>
```

**CSS**:
```css
.map-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: var(--bg);
  z-index: 1000;
  display: flex;
  flex-direction: column;
}

.map-modal.hidden {
  display: none;
}

#full-map {
  flex: 1;
  width: 100%;
}
```

---

### Etapa 5: Implementar MapModalController

**Arquivo**: `controllers/MapModalController.js`

**Responsabilidades**:
1. Receber dados dos locais filtrados (sport + radius atual)
2. Obter posição do usuário (do profile/address)
3. Inicializar mapa Leaflet no modal
4. Adicionar pinos:
   - Pino do usuário (verde #B7EC02) - sempre visível
   - Pinos dos locais (verde claro) - um para cada local da lista
5. Ajustar zoom para mostrar todos os pinos
6. Ao fechar, limpar mapa

**Tratamento de erro - Posição do usuário**:
- Se o profile não tiver address/lat/lng:
  - Não mostrar pino do usuário
  - Centralizar o mapa nos pins dos locais

**Dados necessários**:
```js
{
  userLocation: { lat, lng },
  locations: [
    { id, name, latitude, longitude, ... },
    ...
  ],
  currentSport: 'futebol',
  currentRadius: 5000
}
```

**Funções**:
```js
MapModalController.open(locations, userLocation, sportKey, radius)
MapModalController.close()
MapModalController.renderMap()
```

---

### Etapa 6: Integrar Preview com Modal

**Modificar**: `NearbyController.js`

**Fluxo**:
1. Card com preview (mini-mapa não interativo)
2. Ao clicar no preview → `MapModalController.open(locations, userLoc, currentSportKey, currentRadius)`
3. Modal abre com todos os pins visíveis

---

### Etapa 7: Configurar Pinos

**Cores dos pinos**:

| Elemento | Cor | Código |
|----------|-----|--------|
| **Usuário** | Verde forte | `#B7EC02` |
| **Locais** | Verde claro (50% opacidade) | `rgba(183, 236, 2, 0.5)` |

**Implementação**:
```js
// Pino do usuário
L.divIcon({
  className: 'user-marker',
  html: '<div class="marker-user"></div>',
  iconSize: [16, 16]
})

// Pino dos locais
L.divIcon({
  className: 'location-marker',
  html: '<div class="marker-location"></div>',
  iconSize: [12, 12]
})
```

---

## Fluxo do Usuário

```
1. Usuário está na página EXPLORE
   ↓
2. Vê lista de cards com preview do mapa (mini-mapa não interativo)
   ↓
3. Clica no preview do card
   ↓
4. Modal full-screen abre com:
   - Mapa navegável
   - Pino verde (usuário) baseado no profile
   - Pinos verdes claros (locais)
   - Todos os pins dentro do raio selecionado
   ↓
5. Usuário explora o mapa (scroll, zoom)
   ↓
6. Clica em "✕" para fechar
   ↓
7. Retorna para lista de cards
```

---

## Considerações de Performance

| Ponto | Tratamento |
|-------|-----------|
| **Múltiplos mini-mapas** | Loading preguiçoso (lazy load) - só renderizar quando visível |
| **Mapa completo** | Limpar ao fechar (remover instância Leaflet) |
| **Tiles escuros** | Usar tile server gratuito com cache (CartoDB Dark Matter ou similar) |

---

## Testes MVP

| Cenário | Resultado esperado |
|---------|---------------------|
| Card sem localização | Preview mostra área genérica ou placeholder |
| Card com localização | Preview mostra mini-mapa com pin verde claro |
| Clicar no preview | Modal abre com todos os pins visíveis |
| Posição do usuário definida | Pino verde aparece no mapa |
| Posição do usuário não definida | Mapa centralizado nos pins dos locais (sem pino do usuário) |
| Fechar modal | Mapa limpo, retorna para lista |

---

## Resumo Final

| Etapa | Descrição | Arquivos |
|-------|-----------|----------|
| 1 | Adicionar Leaflet | `views/nearby.html` |
| 2 | Utilitário de configuração | `utils/leaflet-setup.js` |
| 3 | Preview no card | `NearbyController.js`, `style.css` |
| 4 | Modal full-screen | `views/map-modal.html`, CSS |
| 5 | MapModalController | `controllers/MapModalController.js` |
| 6 | Integração | `NearbyController.js` |
| 7 | Pinos customizados | CSS + `leaflet-setup.js` |