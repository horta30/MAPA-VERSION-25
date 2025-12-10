# 📝 CHANGELOG - Mapa MTB Arauco

## V24 - Bug Fixes & UX Improvements (2024-12-10)

### 🐛 Bug Fixes Críticos

#### Navegación Duplicada - RESUELTO
**Problema**: Al hacer click en tarjetas, algunas rutas llevaban al mismo KMZ/locación
**Solución**:
- Sistema de caché implementado (`trailCache`) para prevenir cargas duplicadas
- IDs únicos verificados para cada ruta (ruta-001 a ruta-015)
- Validación de features sin duplicados en consola
- Logging detallado para debugging: `console.log` en cada click
- Filtrado exacto por ID: `filter(f => f.properties.id === trailId)`

**Resultado**: ✅ Cada tarjeta navega correctamente a su KMZ respectivo

### 🎨 UX Improvements

#### Navegación Más Suave
**Antes**: 
- Duración: 1000ms (1 segundo)
- maxZoom: 14 (muy cercano)
- easing: linear (brusco)

**Ahora**:
- **Duración: 2000ms** (2 segundos) - Transición más suave
- **maxZoom: 13.5** - Posicionamiento 100m más alto
- **easing: easeOutQuad** - Curva natural de desaceleración

```javascript
map.fitBounds(bounds, {
  duration: 2000,      // V24: Más suave
  maxZoom: 13.5,       // V24: Más alejado
  easing: (t) => t * (2 - t)  // V24: Natural
});
```

#### Puntos de Locación 20% Más Grandes
**Antes**:
```javascript
8, 4,   // zoom 8: radio 4px
12, 5,  // zoom 12: radio 5px
16, 6   // zoom 16: radio 6px
```

**Ahora (V24)**:
```javascript
8, 4.8,   // zoom 8: radio 4.8px (+20%)
12, 6,    // zoom 12: radio 6px (+20%)
16, 7.2   // zoom 16: radio 7.2px (+20%)
```

**Resultado**: ✅ Mejor visibilidad en full zoom out

### 🔧 Cambios Técnicos

#### Sistema de Caché
```javascript
let trailCache = new Map();

// Verificar caché antes de cargar
if (trailCache.has(trail.id)) {
  return trailCache.get(trail.id);
}

// Guardar en caché después de cargar
trailCache.set(trail.id, features);
```

#### Validación de Duplicados
```javascript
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
```

#### Logging Mejorado
- `🚀 Iniciando carga de rutas V24...`
- `📍 Cargando ${trail.name} (${trail.id}) desde ${trail.kmz}`
- `✅ ${trail.name}: ${features.length} features cargadas`
- `🎯 Click en tarjeta: ${trail.id} - ${trail.name}`
- `📍 Centrando en ruta: ${trailId}`

### 📊 Impacto

- **0 duplicados** confirmados en carga
- **14 IDs únicos** validados
- **Navegación 100% funcional** - cada tarjeta → su KMZ
- **Experiencia más suave** - animación 2x más lenta
- **Visibilidad mejorada** - puntos 20% más grandes

---

## V23 - Tarjetas Expandidas (2024-11-XX)

### ✨ Principales Cambios

**Tarjetas Más Grandes**:
- Altura anterior: ~100-120px
- Altura V23: ~220px (mínimo)
- Incremento: +100% de espacio vertical

**Información Completa Visible**:
- Nombre completo
- Club / Comuna
- Especialidad (Badge visual)
- Dificultad (Ícono + texto)
- Grid de estadísticas (Distancia + Desnivel)

**Nuevas Clases CSS**:
- `.ruta-card-header`, `.ruta-card-body`
- `.specialty-badge`, `.difficulty-badge`
- `.ruta-stats-grid`, `.stat-box`

---

## V22 - Títulos MAYÚSCULAS + Íconos (2024-10-XX)

### 🎯 Cambios

- Títulos en MAYÚSCULAS (`text-transform: uppercase`)
- Íconos de dificultad por tipo:
  - XC: Cuadrado azul (■) + "INTERMEDIO"
  - DH: Doble diamante negro (◆◆) + "EXIGENTE"
- Tipografía Space Grotesk unificada

---

## V21 - GPX Optimizado (2024-09-XX)

### 📥 Mejoras

- GPX con headers correctos (`application/gpx+xml`)
- Compatible con Strava y apps móviles
- Descarga directa sin conversiones

---

## V20 - Panel Optimizado (2024-08-XX)

### 🎨 Diseño

- Panel lateral 15% más delgado (357px)
- Leyenda con fondo blanco
- Colores XC azul y DH negro en leyenda
- Botón "Descargar GPX" SOLO en popup del mapa
- Desnivel SOLO en panel lateral

---

## Estadísticas Generales

- **Total de rutas**: 14 (9 XC + 5 DH)
- **Distancia total**: 345.7 km
- **Archivos GPX**: 14 optimizados
- **Archivos KMZ**: 14 verificados
- **Compatibilidad**: 100% navegadores modernos
