# 🚵 Mapa Interactivo MTB Arauco V24

[![Versión](https://img.shields.io/badge/versión-24-00e5a0)](https://github.com/horta30/MAPA-VERSION-24)
[![Estado](https://img.shields.io/badge/estado-producción-success)](https://horta30.github.io/MAPA-VERSION-24/)

Mapa interactivo de senderos de Mountain Bike en la región de Arauco, Chile. Visualiza rutas de Cross Country (XC) y Downhill (DH) con información completa y descarga de archivos GPX optimizados para Strava.

## 🌟 Novedades V24

### 🐛 Corrección de Bugs Críticos

**Problema resuelto**: Duplicación en navegación al hacer click en tarjetas
- ✅ Sistema de caché mejorado para prevenir carga duplicada
- ✅ IDs únicos verificados para cada ruta
- ✅ Mapeo correcto entre tarjetas y archivos KMZ
- ✅ Logging detallado para debugging
- ✅ Validación de features sin duplicados

### 🎨 Mejoras de UX

**Navegación más suave y precisa**:
- ✅ **Animación suave**: Duración de 2 segundos (antes 1 segundo)
- ✅ **Posicionamiento mejorado**: Zoom 13.5 (100m más alto que antes)
- ✅ **Easing natural**: Curva de animación easeOutQuad
- ✅ **Puntos 20% más grandes**: Mejor visibilidad en zoom out

### ✨ Tarjetas Expandidas (heredado de V23)

**Altura**: ~220px (el doble que versiones anteriores)

Cada tarjeta muestra **toda la información visible** sin necesidad de hacer click:

- ✅ **Nombre completo** de la pista
- ✅ **Club / Comuna** con label claro
- ✅ **Especialidad** con badge visual (XC azul, DH negro)
- ✅ **Dificultad** con ícono internacional (■ INTERMEDIO / ◆◆ EXIGENTE)
- ✅ **Distancia** en caja separada
- ✅ **Desnivel** formato +XXXm/-XXXm

## 🗺️ Características

- **14 senderos** (345.7 km totales)
- **9 rutas XC** - Cross Country / Maratón
- **5 rutas DH** - Downhill / Descenso
- Zoom adaptativo mejorado
- Geolocalización
- Modo enfoque
- GPX descargable
- Navegación sin bugs

## 🚀 Instalación Rápida

### GitHub Pages

1. Fork este repositorio
2. Settings → Pages
3. Branch: main / Folder: (root)
4. ¡Listo! Mapa en línea en 2 minutos

### Uso Local

```bash
git clone https://github.com/horta30/MAPA-VERSION-24.git
cd MAPA-VERSION-24
open index.html
```

## 📁 Estructura

```
MAPA-VERSION-24/
├── index.html          # Página principal
├── css/styles.css      # Estilos V24
├── js/app.js          # Lógica V24
├── data/trails.js     # 14 rutas con IDs únicos
├── gpx/               # 14 archivos GPX
├── kmz/               # 14 archivos KMZ
└── rutas.geojson      # GeoJSON
```

## 🛠️ Tecnologías

- MapLibre GL JS v4
- OpenStreetMap
- JSZip 3.10.1
- Vanilla JavaScript
- CSS3 Variables
- Google Fonts

## 📊 Rutas

### Cross Country (9)

- CICLISMO ZONA 7 - Cauquenes (115 km)
- MAULEN RIDERS - Gorbea (30 km)
- LEFU BIKE - Lebu (28 km)
- PUTU BIKE - Constitución (56 km)
- MTB 3 PEDALES - Mafil (47 km)
- MTB LOS ALAMOS - Arauco (58 km)
- LANPU BIKE - Arauco (43 km)

### Downhill (5)

- SKILL BIKE - Dichato (2.4 km)
- FUNDO MANCO - Coronel (1.2 km)
- HIJOS DE PENCO - Penco (1.9 km)
- PRO BIKE - Curepto (2.4 km)
- PUMONES FAST - Constitución (2.4 km)
- RUKAFEST - Coelemu (1.0 km)

## 📱 Compatibilidad

✅ Chrome/Edge/Firefox/Safari 90+  
✅ iOS Safari, Chrome Android  
✅ Desktop, Tablet, Mobile  
✅ Responsive completo

## 🔄 Historial de Versiones

**V24** - Bug fixes + Navegación mejorada + Puntos más grandes  
**V23** - Tarjetas expandidas con información completa  
**V22** - Títulos MAYÚSCULAS + Íconos de dificultad  
**V21** - GPX optimizado para Strava  
**V20** - Panel optimizado + Leyenda mejorada

## 🐛 Bugs Corregidos en V24

1. ✅ **Duplicación en navegación**: Resuelto con sistema de caché y IDs únicos
2. ✅ **Confusión de KMZ**: Cada ruta apunta correctamente a su archivo
3. ✅ **Navegación brusca**: Animación suave de 2 segundos
4. ✅ **Zoom muy cercano**: Posicionamiento 100m más alto
5. ✅ **Puntos pequeños**: Aumentados 20% en zoom out

## 👤 Autor

**Pablo Horta** - [Gravitas Marketing Solutions](https://gravitas.cl)

---

🚵‍♂️ **¡Buen pedaleo!**

**Demo**: [https://horta30.github.io/MAPA-VERSION-24/](https://horta30.github.io/MAPA-VERSION-24/)
