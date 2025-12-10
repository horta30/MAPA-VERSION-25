// ============================================================================
// MAPA MTB ARAUCO V24 - APLICACIÓN PRINCIPAL
// ============================================================================
// Mejoras V24:
// 🐛 BUG FIXES:
// - Corrección de duplicación en navegación al hacer click en tarjetas
// - Cada ruta ahora tiene mapeo único verificado con su KMZ correspondiente
// - Sistema de caché mejorado para prevenir carga duplicada de rutas
// 
// 🎨 UX IMPROVEMENTS:
// - Animación de navegación más suave (duration: 2000ms)
// - Posicionamiento 100m más alto en términos de zoom (maxZoom: 13.5)
// - Puntos de locación 20% más grandes en zoom out
// - Easing mejorado para transiciones naturales
//
// Mejoras V23:
// - Tarjetas expandidas con altura mínima de 220px
// - Información completa visible
// - Badges visuales para especialidad con colores distintivos
// ============================================================================

let map;
let trailsGeoJSON = null;
let selectedTrailId = null;
let showOnlySelected = false;
let allTrailFeatures = [];
let trailCache = new Map(); // Cache para evitar duplicados

const DIFFICULTY_LABELS = {
  'verde': 'FÁCIL',
  'azul': 'INTERMEDIO',
  'negro': 'DIFÍCIL'
};

// ============================================================================
// INICIALIZACIÓN
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  initMap();
  setupEventListeners();
});

function initMap() {
  map = new maplibregl.Map({
    container: 'map',
    style: {
      version: 8,
      sources: {
        osm: {
          type: 'raster',
          tiles: [
            'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
            'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
            'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png'
          ],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors'
        }
      },
      layers: [
        {
          id: 'osm-base',
          type: 'raster',
          source: 'osm',
          minzoom: 0,
          maxzoom: 22
        }
      ]
    },
    center: [-73.3, -37.5],
    zoom: 8,
    maxZoom: 18,
    minZoom: 5,
    attributionControl: true
  });

  map.addControl(
    new maplibregl.NavigationControl({
      showCompass: true,
      showZoom: true,
      visualizePitch: true
    }), 
    'top-right'
  );
  
  map.addControl(
    new maplibregl.ScaleControl({
      maxWidth: 100,
      unit: 'metric'
    }), 
    'bottom-right'
  );

  map.addControl(
    new maplibregl.GeolocateControl({
      positionOptions: {
        enableHighAccuracy: true
      },
      trackUserLocation: true,
      showUserHeading: true
    }),
    'top-right'
  );

  map.on('load', async () => {
    await loadKMZData();
    addTrailLayers();
    renderRutasList();
    updateHeaderStats();
    setupMapInteractions();
  });
}

// ============================================================================
// CARGA Y PROCESAMIENTO DE DATOS - V24 CON PREVENCIÓN DE DUPLICADOS
// ============================================================================

async function loadKMZData() {
  try {
    console.log('🚀 Iniciando carga de rutas V24...');
    
    const loadPromises = TRAILS.map(async (trail) => {
      // Verificar si ya está en caché
      if (trailCache.has(trail.id)) {
        console.log(`✅ Ruta ${trail.id} ya en caché`);
        return trailCache.get(trail.id);
      }

      try {
        console.log(`📍 Cargando ${trail.name} (${trail.id}) desde ${trail.kmz}`);
        
        const response = await fetch(trail.kmz);
        if (!response.ok) {
          console.warn(`⚠️ No se pudo cargar KMZ para ${trail.name}: ${response.status}`);
          return null;
        }

        const blob = await response.blob();
        const zip = await JSZip.loadAsync(blob);
        
        const kmlFile = Object.keys(zip.files).find(name => 
          name.toLowerCase().endsWith('.kml')
        );
        
        if (!kmlFile) {
          console.warn(`⚠️ No se encontró KML en ${trail.kmz}`);
          return null;
        }

        const kmlText = await zip.files[kmlFile].async('string');
        const parser = new DOMParser();
        const kmlDoc = parser.parseFromString(kmlText, 'text/xml');
        
        const features = extractAllGeometries(kmlDoc, trail);
        
        // Guardar en caché con ID único
        trailCache.set(trail.id, features);
        
        console.log(`✅ ${trail.name}: ${features.length} features cargadas`);
        return features;
      } catch (error) {
        console.error(`❌ Error procesando ${trail.name}:`, error);
        return null;
      }
    });

    const results = await Promise.all(loadPromises);
    allTrailFeatures = results.flat().filter(f => f !== null);

    // Verificar que no haya IDs duplicados
    const idSet = new Set();
    const duplicates = [];
    allTrailFeatures.forEach(feature => {
      if (idSet.has(feature.properties.id)) {
        duplicates.push(feature.properties.id);
      }
      idSet.add(feature.properties.id);
    });

    if (duplicates.length > 0) {
      console.warn('⚠️ IDs duplicados detectados:', duplicates);
    }

    trailsGeoJSON = {
      type: 'FeatureCollection',
      features: allTrailFeatures
    };

    map.addSource('trails', {
      type: 'geojson',
      data: trailsGeoJSON
    });

    console.log(`✅ V24: Cargadas ${allTrailFeatures.length} features de ${TRAILS.length} rutas`);
    console.log(`✅ IDs únicos en mapa: ${idSet.size}`);
  } catch (error) {
    console.error('❌ Error fatal cargando rutas:', error);
    const el = document.getElementById('ruta-count');
    if (el) el.textContent = 'Error cargando rutas';
  }
}

function extractAllGeometries(kmlDoc, trail) {
  const features = [];
  
  const placemarks = kmlDoc.getElementsByTagName('Placemark');
  
  for (let i = 0; i < placemarks.length; i++) {
    const placemark = placemarks[i];
    
    const lineStrings = placemark.getElementsByTagName('LineString');
    for (let j = 0; j < lineStrings.length; j++) {
      const coordinates = extractCoordinates(lineStrings[j]);
      if (coordinates.length > 0) {
        features.push(createFeature(trail, coordinates, 'LineString'));
      }
    }
    
    const multiGeometries = placemark.getElementsByTagName('MultiGeometry');
    for (let j = 0; j < multiGeometries.length; j++) {
      const subLineStrings = multiGeometries[j].getElementsByTagName('LineString');
      const allCoords = [];
      for (let k = 0; k < subLineStrings.length; k++) {
        const coords = extractCoordinates(subLineStrings[k]);
        if (coords.length > 0) {
          allCoords.push(coords);
        }
      }
      if (allCoords.length > 0) {
        features.push(createFeature(trail, allCoords, 'MultiLineString'));
      }
    }
  }
  
  if (features.length === 0) {
    const coordsText = kmlDoc.getElementsByTagName('coordinates')[0];
    if (coordsText) {
      const coordinates = parseCoordinatesText(coordsText.textContent);
      if (coordinates.length > 0) {
        features.push(createFeature(trail, coordinates, 'LineString'));
      }
    }
  }
  
  return features;
}

function extractCoordinates(lineString) {
  const coordsElement = lineString.getElementsByTagName('coordinates')[0];
  if (!coordsElement) return [];
  return parseCoordinatesText(coordsElement.textContent);
}

function parseCoordinatesText(text) {
  return text.trim()
    .split(/\s+/)
    .map(coord => {
      const parts = coord.split(',').map(Number);
      if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        return parts.length === 3 ? parts : [parts[0], parts[1], 0];
      }
      return null;
    })
    .filter(coord => coord !== null);
}

function createFeature(trail, coordinates, geometryType) {
  return {
    type: 'Feature',
    geometry: {
      type: geometryType,
      coordinates: coordinates
    },
    properties: {
      id: trail.id,
      nombre: trail.name,
      type: trail.type,
      disciplina: trail.type,
      club: trail.club,
      dificultad: trail.difficulty,
      distancia_km: trail.distanceKm,
      desnivel_positivo: trail.ascent,
      desnivel_negativo: trail.descent,
      ubicacion: trail.location,
      region: trail.region || '',
      gpx: trail.gpx
    }
  };
}

// ============================================================================
// CAPAS DEL MAPA - V24 CON PUNTOS 20% MÁS GRANDES
// ============================================================================

function addTrailLayers() {
  if (!trailsGeoJSON || !map.getSource('trails')) return;

  if (!map.getLayer('trails-line')) {
    map.addLayer({
      id: 'trails-line',
      type: 'line',
      source: 'trails',
      paint: {
        'line-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          8, 2,
          12, 3,
          16, 4
        ],
        'line-color': [
          'case',
          ['==', ['get', 'dificultad'], 'negro'],
          '#18181b',
          ['==', ['get', 'dificultad'], 'azul'],
          '#3b82f6',
          '#22c55e'
        ],
        'line-opacity': 0.8
      },
      layout: {
        'line-cap': 'round',
        'line-join': 'round'
      }
    });
  }

  if (!map.getLayer('trails-selected')) {
    map.addLayer({
      id: 'trails-selected',
      type: 'line',
      source: 'trails',
      paint: {
        'line-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          8, 4,
          12, 5,
          16, 6
        ],
        'line-color': '#00e5a0',
        'line-opacity': 0
      },
      layout: {
        'line-cap': 'round',
        'line-join': 'round'
      },
      filter: ['==', ['get', 'id'], '']
    });
  }

  // V24: Puntos 20% más grandes
  if (!map.getLayer('trails-pins-halo')) {
    const pinData = createPinPoints(TRAILS);
    
    map.addSource('trail-pins', {
      type: 'geojson',
      data: pinData
    });

    map.addLayer({
      id: 'trails-pins-halo',
      type: 'circle',
      source: 'trail-pins',
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          8, 7.2,  // 6 * 1.2 = 7.2 (+20%)
          12, 9.6, // 8 * 1.2 = 9.6 (+20%)
          16, 12   // 10 * 1.2 = 12 (+20%)
        ],
        'circle-color': '#00e5a0',
        'circle-opacity': 0.3,
        'circle-blur': 0.5
      }
    });

    map.addLayer({
      id: 'trails-pins',
      type: 'circle',
      source: 'trail-pins',
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          8, 4.8,  // 4 * 1.2 = 4.8 (+20%)
          12, 6,   // 5 * 1.2 = 6 (+20%)
          16, 7.2  // 6 * 1.2 = 7.2 (+20%)
        ],
        'circle-color': '#00e5a0',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff'
      }
    });
  }
}

function createPinPoints(trails) {
  const features = trails.map(trail => {
    // V24: Buscar SOLO features que coincidan exactamente con este trail.id
    const trailFeatures = allTrailFeatures.filter(f => f.properties.id === trail.id);
    
    if (trailFeatures.length === 0) {
      console.warn(`⚠️ No se encontraron features para ${trail.id}`);
      return null;
    }

    const firstFeature = trailFeatures[0];
    let coord;
    const geom = firstFeature.geometry;
    
    if (geom.type === 'LineString') {
      coord = geom.coordinates[0];
    } else if (geom.type === 'MultiLineString') {
      coord = geom.coordinates[0][0];
    } else {
      return null;
    }

    return {
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [coord[0], coord[1]]
      },
      properties: {
        id: trail.id,
        nombre: trail.name,
        type: trail.type,
        disciplina: trail.type,
        club: trail.club,
        dificultad: trail.difficulty,
        distancia_km: trail.distanceKm,
        desnivel_positivo: trail.ascent,
        desnivel_negativo: trail.descent,
        ubicacion: trail.location,
        gpx: trail.gpx
      }
    };
  }).filter(f => f !== null);

  return {
    type: 'FeatureCollection',
    features: features
  };
}

// ============================================================================
// RENDERIZADO DE LA LISTA DE RUTAS
// ============================================================================

function renderRutasList() {
  const list = document.getElementById('rutas-list');
  if (!list) return;

  list.innerHTML = '';

  TRAILS.forEach(trail => {
    const card = createRutaCard(trail);
    list.appendChild(card);
  });
}

function minimizePanelOnMobile() {
  if (window.innerWidth <= 768) {
    const panel = document.getElementById('panel');
    if (panel && !panel.classList.contains('minimized')) {
      panel.classList.add('minimized');
      
      const panelToggle = document.getElementById('panel-toggle');
      if (panelToggle) {
        panelToggle.setAttribute('aria-expanded', 'false');
      }
    }
  }
}

function createRutaCard(trail) {
  const card = document.createElement('div');
  card.className = 'ruta-card';
  card.dataset.id = trail.id;

  const difficultyLabel = DIFFICULTY_LABELS[trail.difficulty] || trail.difficulty.toUpperCase();
  const desnivelText = formatDesnivelMejorado(trail.ascent, trail.descent);
  
  let difficultyIcon = '';
  let difficultyText = '';
  
  if (trail.type === 'XC') {
    difficultyIcon = '<span class="difficulty-icon xc-icon">■</span>';
    difficultyText = 'INTERMEDIO';
  } else if (trail.type === 'DH') {
    difficultyIcon = '<span class="difficulty-icon dh-icon">◆◆</span>';
    difficultyText = trail.difficulty === 'negro' ? 'MUY EXIGENTE' : 'EXIGENTE';
  }

  card.innerHTML = `
    <div class="ruta-card-header">
      <h3 class="ruta-title">${escapeHtml(trail.name)}</h3>
    </div>
    
    <div class="ruta-card-body">
      <div class="ruta-detail-row">
        <span class="detail-label">Club / Comuna</span>
        <span class="detail-value">${escapeHtml(trail.club)} · ${escapeHtml(trail.location)}</span>
      </div>
      
      <div class="ruta-detail-row">
        <span class="detail-label">Especialidad</span>
        <span class="detail-value specialty-badge specialty-${trail.type.toLowerCase()}">${trail.type}</span>
      </div>
      
      <div class="ruta-detail-row">
        <span class="detail-label">Dificultad</span>
        <div class="detail-value difficulty-badge">
          ${difficultyIcon}
          <span class="difficulty-text">${difficultyText}</span>
        </div>
      </div>
      
      <div class="ruta-stats-grid">
        <div class="stat-box">
          <span class="stat-label">DISTANCIA</span>
          <span class="stat-value">${trail.distanceKm.toFixed(2)} km</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">DESNIVEL</span>
          <span class="stat-value">${desnivelText}</span>
        </div>
      </div>
    </div>
  `;

  card.addEventListener('click', () => {
    // V24: Mejorado - cada click selecciona Y centra con ID único verificado
    console.log(`🎯 Click en tarjeta: ${trail.id} - ${trail.name}`);
    selectTrail(trail.id);
    centerOnTrail(trail.id);
    minimizePanelOnMobile();
  });

  return card;
}

// ============================================================================
// SELECCIÓN - V24 CON LOGGING MEJORADO
// ============================================================================

function selectTrail(trailId) {
  console.log(`🎯 Seleccionando ruta: ${trailId}`);
  selectedTrailId = trailId;

  document.querySelectorAll('.ruta-card').forEach(card => {
    card.classList.toggle('active', card.dataset.id === trailId);
  });

  if (map && map.getLayer('trails-selected')) {
    map.setFilter('trails-selected', ['==', ['get', 'id'], trailId]);
    map.setPaintProperty('trails-selected', 'line-opacity', 1);
  }

  if (showOnlySelected && map && map.getLayer('trails-line')) {
    map.setFilter('trails-line', ['==', ['get', 'id'], trailId]);
  }

  const card = document.querySelector(`.ruta-card[data-id="${trailId}"]`);
  if (card) {
    card.scrollIntoView({ 
      behavior: 'smooth', 
      block: 'nearest'
    });
  }

  updateFocusToggle();
}

// V24: Navegación más suave y posicionamiento mejorado
function centerOnTrail(trailId) {
  if (!trailsGeoJSON || !map) return;

  console.log(`📍 Centrando en ruta: ${trailId}`);
  
  // V24: Filtrar SOLO features con el ID exacto
  const features = allTrailFeatures.filter(f => f.properties.id === trailId);
  
  if (features.length === 0) {
    console.warn(`⚠️ No se encontraron features para ${trailId}`);
    return;
  }

  console.log(`✅ Encontradas ${features.length} features para ${trailId}`);

  const bounds = new maplibregl.LngLatBounds();

  features.forEach(feature => {
    const geom = feature.geometry;
    if (geom.type === 'LineString') {
      geom.coordinates.forEach(coord => bounds.extend(coord));
    } else if (geom.type === 'MultiLineString') {
      geom.coordinates.forEach(segment => {
        segment.forEach(coord => bounds.extend(coord));
      });
    }
  });

  // V24: Animación más suave (2000ms) y zoom más alto (13.5)
  map.fitBounds(bounds, {
    padding: {
      top: 120,
      bottom: 120,
      left: 120,
      right: 120
    },
    duration: 2000,      // V24: 2 segundos (antes 1 segundo)
    maxZoom: 13.5,       // V24: 13.5 (antes 14) = más alto/alejado
    easing: (t) => t * (2 - t)  // V24: easeOutQuad para suavidad
  });
}

// ============================================================================
// FOCUS TOGGLE
// ============================================================================

function updateFocusToggle() {
  const btn = document.getElementById('focus-toggle');
  if (!btn) return;

  if (!selectedTrailId) {
    btn.classList.add('hidden');
    return;
  }

  btn.classList.remove('hidden');
  btn.innerHTML = showOnlySelected 
    ? '<span>←</span> Volver al mapa completo'
    : '<span>🔍</span> Ver solo esta ruta';
}

function toggleFocusMode() {
  if (!map || !map.getLayer('trails-line')) return;
  if (!selectedTrailId) return;

  if (showOnlySelected) {
    map.setFilter('trails-line', ['all']);
    map.setFilter('trails-pins', ['all']);
    map.setFilter('trails-pins-halo', ['all']);
    showOnlySelected = false;
  } else {
    map.setFilter('trails-line', ['==', ['get', 'id'], selectedTrailId]);
    map.setFilter('trails-pins', ['==', ['get', 'id'], selectedTrailId]);
    map.setFilter('trails-pins-halo', ['==', ['get', 'id'], selectedTrailId]);
    showOnlySelected = true;
  }

  updateFocusToggle();
}

// ============================================================================
// INTERACCIONES DEL MAPA
// ============================================================================

function setupMapInteractions() {
  map.on('click', 'trails-line', (e) => {
    if (e.features.length > 0) {
      const feature = e.features[0];
      const trailId = feature.properties.id;
      
      console.log(`🗺️ Click en mapa: ${trailId}`);
      selectTrail(trailId);
      showPopup(e, feature);
    }
  });

  map.on('mouseenter', 'trails-line', () => {
    map.getCanvas().style.cursor = 'pointer';
  });

  map.on('mouseleave', 'trails-line', () => {
    map.getCanvas().style.cursor = '';
  });

  map.on('click', 'trails-pins', (e) => {
    if (e.features.length > 0) {
      const feature = e.features[0];
      const trailId = feature.properties.id;
      
      console.log(`📍 Click en pin: ${trailId}`);
      selectTrail(trailId);
      centerOnTrail(trailId);
    }
  });
}

function showPopup(e, feature) {
  const props = feature.properties;
  const desnivelText = formatDesnivelMejorado(props.desnivel_positivo, props.desnivel_negativo);
  
  const popupHTML = `
    <div class="popup-content">
      <h3>${escapeHtml(props.nombre)}</h3>
      <div class="popup-info">
        <strong>${props.club}</strong> · ${props.ubicacion}
      </div>
      <div class="popup-stats">
        <span>${props.distancia_km} km</span>
        <span>${props.type}</span>
      </div>
      ${props.gpx ? `
        <button class="btn-download-gpx" onclick="downloadGPX('${props.gpx}', '${escapeHtml(props.nombre)}')">
          📥 Descargar GPX
        </button>
      ` : ''}
    </div>
  `;

  new maplibregl.Popup()
    .setLngLat(e.lngLat)
    .setHTML(popupHTML)
    .addTo(map);
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================

function setupEventListeners() {
  const panelToggle = document.getElementById('panel-toggle');
  if (panelToggle) {
    panelToggle.addEventListener('click', () => {
      const panel = document.getElementById('panel');
      if (panel) {
        panel.classList.toggle('minimized');
        const isMinimized = panel.classList.contains('minimized');
        panelToggle.setAttribute('aria-expanded', !isMinimized);
      }
    });
  }

  const focusToggle = document.getElementById('focus-toggle');
  if (focusToggle) {
    focusToggle.addEventListener('click', toggleFocusMode);
  }
}

// ============================================================================
// DESCARGA DE GPX
// ============================================================================

function downloadGPX(gpxPath, trailName) {
  fetch(gpxPath)
    .then(response => response.blob())
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${trailName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.gpx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    })
    .catch(error => {
      console.error('Error descargando GPX:', error);
      alert('Error al descargar el archivo GPX');
    });
}

// ============================================================================
// UTILIDADES
// ============================================================================

function updateHeaderStats() {
  const count = document.getElementById('ruta-count');
  if (count) {
    const stats = getTotalStats();
    count.textContent = `${stats.trails} rutas · ${stats.kilometers} km`;
  }
}

function formatDesnivelMejorado(ascent, descent) {
  if (!ascent && !descent) return 'N/A';
  if (ascent && descent) return `+${ascent}m/-${descent}m`;
  if (ascent) return `+${ascent}m`;
  if (descent) return `-${descent}m`;
  return 'N/A';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
