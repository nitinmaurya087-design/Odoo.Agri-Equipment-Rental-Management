'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import {
  Crosshair,
  Layers,
  Map as MapIcon,
  Mountain,
  Navigation,
  Search,
  Tractor,
  Users,
  HardHat,
  Calendar,
  X,
  AlertCircle,
  ExternalLink,
  Square,
  Play,
  Compass,
  Route as RouteIcon,
} from 'lucide-react'
import { useDemo } from '@/components/demo/DemoContext'
import {
  MAP_TILE_PROVIDERS,
  createAccuracyCirclePolygon,
  haversineDistanceKm,
  type GpsState,
  type MapBaseStyle,
} from '@/lib/geo'

type DemoMarkerKind = 'equipment' | 'operator' | 'farmer' | 'booking'

interface DemoMapMarker {
  id: string
  kind: DemoMarkerKind
  title: string
  subtitle: string
  status: string
  latitude: number
  longitude: number
  href: string
  isSample: true
}

// Clearly labeled sample village coordinates around Lucknow–Barabanki agricultural belt (DEMO MODE only)
const VILLAGE_COORDS: Record<string, [number, number]> = {
  Barabanki: [26.9268, 81.1912],
  Sitapur: [27.5619, 80.6827],
  Unnao: [26.5393, 80.4878],
  Hardoi: [27.3945, 80.1311],
  RaeBareli: [26.2345, 81.2409],
  Malihabad: [26.9195, 80.7087],
  BakshiKaTalab: [27.0014, 80.9318],
  Mohanlalganj: [26.6789, 80.9866],
}

const FALLBACK_HUBS: [number, number][] = Object.values(VILLAGE_COORDS)

function resolveSampleCoord(village: string, index: number, jitterSeed: number): [number, number] {
  const key = Object.keys(VILLAGE_COORDS).find((k) =>
    village.toLowerCase().replace(/\s+/g, '').includes(k.toLowerCase())
  )
  const base = key ? VILLAGE_COORDS[key] : FALLBACK_HUBS[index % FALLBACK_HUBS.length]
  // Small deterministic offset so markers in the same village don't stack on top of each other
  const latOffset = ((jitterSeed % 7) - 3) * 0.0085
  const lngOffset = (((jitterSeed * 3) % 7) - 3) * 0.0095
  return [base[0] + latOffset, base[1] + lngOffset]
}

const DEMO_CENTER: [number, number] = [80.9462, 26.8467]

const KIND_COLORS: Record<DemoMarkerKind, string> = {
  equipment: '#10b981',
  operator: '#0284c7',
  farmer: '#d97706',
  booking: '#e11d48',
}

const GPS_LABELS: Record<GpsState, { label: string; color: string }> = {
  permission_required: { label: 'Permission Required', color: 'text-stone-600' },
  connecting: { label: 'GPS Connecting…', color: 'text-amber-600' },
  active: { label: 'GPS Active', color: 'text-emerald-700' },
  unavailable: { label: 'GPS Unavailable', color: 'text-rose-600' },
  denied: { label: 'Permission Denied', color: 'text-rose-700' },
  stopped: { label: 'GPS Stopped', color: 'text-stone-500' },
}

function buildStyle(style: MapBaseStyle, is3D: boolean): maplibregl.StyleSpecification {
  const sources: maplibregl.StyleSpecification['sources'] = {}
  const layers: maplibregl.StyleSpecification['layers'] = []

  if (style === 'satellite' || style === 'hybrid') {
    sources.base = {
      type: 'raster',
      tiles: [MAP_TILE_PROVIDERS.satellite],
      tileSize: 256,
      attribution: 'Imagery © Esri',
    }
    layers.push({ id: 'base-tiles', type: 'raster', source: 'base', minzoom: 0, maxzoom: 19 })
    if (style === 'hybrid') {
      sources.roads = { type: 'raster', tiles: [MAP_TILE_PROVIDERS.hybridRoads], tileSize: 256 }
      sources.labels = { type: 'raster', tiles: [MAP_TILE_PROVIDERS.hybridLabels], tileSize: 256 }
      layers.push({ id: 'hybrid-roads', type: 'raster', source: 'roads', minzoom: 0, maxzoom: 19 })
      layers.push({ id: 'hybrid-labels', type: 'raster', source: 'labels', minzoom: 0, maxzoom: 19 })
    }
  } else if (style === 'terrain') {
    sources.base = {
      type: 'raster',
      tiles: [MAP_TILE_PROVIDERS.terrain],
      tileSize: 256,
      attribution: '© OpenStreetMap, SRTM | OpenTopoMap',
    }
    layers.push({ id: 'base-tiles', type: 'raster', source: 'base', minzoom: 0, maxzoom: 17 })
  } else {
    sources.base = {
      type: 'raster',
      tiles: [MAP_TILE_PROVIDERS.osm],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    }
    layers.push({ id: 'base-tiles', type: 'raster', source: 'base', minzoom: 0, maxzoom: 19 })
  }

  if (is3D) {
    sources.terrainDem = {
      type: 'raster-dem',
      tiles: [MAP_TILE_PROVIDERS.terrainDem],
      tileSize: 256,
      encoding: 'terrarium',
    }
  }

  return {
    version: 8,
    sources,
    layers,
    ...(is3D ? { terrain: { source: 'terrainDem', exaggeration: 1.6 } } : {}),
  }
}

export function DemoMapClient() {
  const { equipment, operators, farmers, bookings } = useDemo()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const userMarkerRef = useRef<maplibregl.Marker | null>(null)
  const watchIdRef = useRef<number | null>(null)

  const [baseStyle, setBaseStyle] = useState<MapBaseStyle>('osm')
  const [is3D, setIs3D] = useState(false)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({
    equipment: true,
    operator: true,
    farmer: true,
    booking: true,
  })
  const [selected, setSelected] = useState<DemoMapMarker | null>(null)
  const [showRoute, setShowRoute] = useState(true)

  const [gpsState, setGpsState] = useState<GpsState>('permission_required')
  const [gpsError, setGpsError] = useState<string | null>(null)
  const [devicePos, setDevicePos] = useState<{
    latitude: number
    longitude: number
    accuracy: number
    updatedAt: string
  } | null>(null)
  const [tracking, setTracking] = useState(false)

  const allMarkers = useMemo<DemoMapMarker[]>(() => {
    const out: DemoMapMarker[] = []
    equipment.forEach((e, i) => {
      const [lat, lng] = resolveSampleCoord(e.name, i, i + 1)
      out.push({
        id: e.id,
        kind: 'equipment',
        title: e.name,
        subtitle: `${e.category} · ${e.registrationNo}`,
        status: e.status,
        latitude: lat,
        longitude: lng,
        href: '/demo/equipment',
        isSample: true,
      })
    })
    operators.forEach((o, i) => {
      const [lat, lng] = resolveSampleCoord(o.village, i, i + 11)
      out.push({
        id: o.id,
        kind: 'operator',
        title: o.name,
        subtitle: `${o.specialization} · ${o.village}`,
        status: o.status,
        latitude: lat,
        longitude: lng,
        href: '/demo/operators',
        isSample: true,
      })
    })
    farmers.forEach((f, i) => {
      const [lat, lng] = resolveSampleCoord(f.village, i, i + 23)
      out.push({
        id: f.id,
        kind: 'farmer',
        title: f.name,
        subtitle: `${f.village}, ${f.district} · ${f.landAreaAcres} ac`,
        status: f.status,
        latitude: lat,
        longitude: lng,
        href: '/demo/farmers',
        isSample: true,
      })
    })
    bookings.forEach((b, i) => {
      const [lat, lng] = resolveSampleCoord(b.village, i, i + 37)
      out.push({
        id: b.id,
        kind: 'booking',
        title: b.bookingNo,
        subtitle: `${b.equipmentName} · ${b.farmerName}`,
        status: b.status,
        latitude: lat,
        longitude: lng,
        href: '/demo/bookings',
        isSample: true,
      })
    })
    return out
  }, [equipment, operators, farmers, bookings])

  const filteredMarkers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allMarkers.filter((m) => {
      if (!filters[m.kind]) return false
      if (!q) return true
      return m.title.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q)
    })
  }, [allMarkers, filters, search])

  const filteredRef = useRef<DemoMapMarker[]>(filteredMarkers)
  useEffect(() => {
    filteredRef.current = filteredMarkers
  }, [filteredMarkers])

  // Initialize MapLibre
  useEffect(() => {
    const el = containerRef.current
    if (!el || mapRef.current) return
    if (typeof window !== 'undefined' && typeof maplibregl.setWorkerUrl === 'function') {
      maplibregl.setWorkerUrl('/maplibre-gl-worker.js')
    }
    const map = new maplibregl.Map({
      container: el,
      style: buildStyle('osm', false),
      center: DEMO_CENTER,
      zoom: 8.2,
      pitch: 0,
      bearing: 0,
      maxPitch: 75,
    })
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right')
    mapRef.current = map

    return () => {
      userMarkerRef.current?.remove()
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Switch style & 2D/3D terrain
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    map.setStyle(buildStyle(baseStyle, is3D))
    map.easeTo({ pitch: is3D ? 58 : 0, bearing: is3D ? -18 : 0, duration: 650 })
  }, [baseStyle, is3D])

  // Render clustered sample markers
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const syncClusters = () => {
      if (!map.isStyleLoaded()) return
      const geoData: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: filteredMarkers.map((rec) => ({
          type: 'Feature',
          properties: { id: rec.id, kind: rec.kind, title: rec.title, color: KIND_COLORS[rec.kind] },
          geometry: { type: 'Point', coordinates: [rec.longitude, rec.latitude] },
        })),
      }

      const existing = map.getSource('demo-markers') as maplibregl.GeoJSONSource | undefined
      if (existing) {
        existing.setData(geoData)
        return
      }

      map.addSource('demo-markers', {
        type: 'geojson',
        data: geoData,
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 48,
      })

      map.addLayer({
        id: 'demo-clusters',
        type: 'circle',
        source: 'demo-markers',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': ['step', ['get', 'point_count'], '#10b981', 8, '#0284c7', 16, '#d97706'],
          'circle-radius': ['step', ['get', 'point_count'], 16, 8, 21, 16, 26],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      })
      map.addLayer({
        id: 'demo-cluster-count',
        type: 'symbol',
        source: 'demo-markers',
        filter: ['has', 'point_count'],
        layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 12 },
        paint: { 'text-color': '#ffffff' },
      })
      map.addLayer({
        id: 'demo-unclustered',
        type: 'circle',
        source: 'demo-markers',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': ['get', 'color'],
          'circle-radius': 8.5,
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      })

      map.on('click', 'demo-clusters', (e) => {
        const feats = map.queryRenderedFeatures(e.point, { layers: ['demo-clusters'] })
        const clusterId = feats[0]?.properties?.cluster_id
        const src = map.getSource('demo-markers') as maplibregl.GeoJSONSource | undefined
        if (!src || typeof clusterId !== 'number') return
        void src.getClusterExpansionZoom(clusterId).then((zoom) => {
          const geom = feats[0].geometry
          if (geom.type === 'Point') map.easeTo({ center: geom.coordinates as [number, number], zoom })
        })
      })

      map.on('click', 'demo-unclustered', (e) => {
        const props = e.features?.[0]?.properties
        if (!props) return
        const found = filteredRef.current.find((r) => r.id === props.id && r.kind === props.kind)
        if (found) {
          setSelected(found)
          setShowRoute(true)
          map.flyTo({ center: [found.longitude, found.latitude], zoom: Math.max(map.getZoom(), 12.5), duration: 650 })
        }
      })

      map.on('mouseenter', 'demo-clusters', () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'demo-clusters', () => {
        map.getCanvas().style.cursor = ''
      })
      map.on('mouseenter', 'demo-unclustered', () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'demo-unclustered', () => {
        map.getCanvas().style.cursor = ''
      })
    }

    if (map.isStyleLoaded()) syncClusters()
    else map.once('styledata', syncClusters)
  }, [filteredMarkers, baseStyle, is3D])

  // Real device GPS marker + accuracy circle + route line
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const syncOverlays = () => {
      if (!map.isStyleLoaded()) return
      if (devicePos) {
        if (!userMarkerRef.current) {
          const dot = document.createElement('div')
          dot.style.width = '16px'
          dot.style.height = '16px'
          dot.style.borderRadius = '9999px'
          dot.style.backgroundColor = '#2563eb'
          dot.style.border = '3px solid #ffffff'
          dot.style.boxShadow = '0 0 0 6px rgba(37,99,235,0.28)'
          userMarkerRef.current = new maplibregl.Marker({ element: dot })
            .setLngLat([devicePos.longitude, devicePos.latitude])
            .addTo(map)
        } else {
          userMarkerRef.current.setLngLat([devicePos.longitude, devicePos.latitude])
        }

        const circleGeo = createAccuracyCirclePolygon(
          { latitude: devicePos.latitude, longitude: devicePos.longitude },
          Math.max(5, devicePos.accuracy)
        )
        const existingSrc = map.getSource('demo-gps-accuracy') as maplibregl.GeoJSONSource | undefined
        if (existingSrc) {
          existingSrc.setData(circleGeo)
        } else {
          map.addSource('demo-gps-accuracy', { type: 'geojson', data: circleGeo })
          map.addLayer({
            id: 'demo-gps-accuracy-fill',
            type: 'fill',
            source: 'demo-gps-accuracy',
            paint: { 'fill-color': '#2563eb', 'fill-opacity': 0.14 },
          })
          map.addLayer({
            id: 'demo-gps-accuracy-line',
            type: 'line',
            source: 'demo-gps-accuracy',
            paint: { 'line-color': '#2563eb', 'line-width': 1.5 },
          })
        }
      }

      const routeData: GeoJSON.FeatureCollection =
        showRoute && devicePos && selected
          ? {
              type: 'FeatureCollection',
              features: [
                {
                  type: 'Feature',
                  properties: {},
                  geometry: {
                    type: 'LineString',
                    coordinates: [
                      [devicePos.longitude, devicePos.latitude],
                      [selected.longitude, selected.latitude],
                    ],
                  },
                },
              ],
            }
          : { type: 'FeatureCollection', features: [] }

      const routeSrc = map.getSource('demo-gps-route') as maplibregl.GeoJSONSource | undefined
      if (routeSrc) routeSrc.setData(routeData)
      else {
        map.addSource('demo-gps-route', { type: 'geojson', data: routeData })
        map.addLayer({
          id: 'demo-gps-route-line',
          type: 'line',
          source: 'demo-gps-route',
          paint: { 'line-color': '#059669', 'line-width': 3.5, 'line-dasharray': [2, 2] },
        })
      }
    }

    if (map.isStyleLoaded()) syncOverlays()
    else map.once('styledata', syncOverlays)
  }, [devicePos, selected, showRoute, baseStyle, is3D])

  const handleLocateOnce = useCallback(() => {
    setGpsError(null)
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGpsState('unavailable')
      setGpsError('Geolocation is not supported by this browser/device.')
      return
    }
    if (!window.isSecureContext) {
      setGpsState('unavailable')
      setGpsError('Device GPS requires HTTPS.')
      return
    }
    setGpsState('connecting')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          updatedAt: new Date(pos.timestamp).toLocaleTimeString('en-IN'),
        }
        setDevicePos(next)
        setGpsState('active')
        mapRef.current?.flyTo({ center: [next.longitude, next.latitude], zoom: 14, duration: 850 })
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsState('denied')
          setGpsError('Location permission denied. Allow location access in your browser settings.')
        } else if (err.code === err.TIMEOUT) {
          setGpsState('unavailable')
          setGpsError('GPS request timed out. Please retry.')
        } else {
          setGpsState('unavailable')
          setGpsError('Device location is currently unavailable.')
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    )
  }, [])

  const startTracking = useCallback(() => {
    setGpsError(null)
    if (!navigator.geolocation) {
      setGpsState('unavailable')
      setGpsError('Geolocation is not supported by this browser.')
      return
    }
    if (watchIdRef.current !== null) return
    setGpsState('connecting')
    setTracking(true)
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setDevicePos({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          updatedAt: new Date(pos.timestamp).toLocaleTimeString('en-IN'),
        })
        setGpsState('active')
      },
      (err) => {
        setTracking(false)
        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current)
          watchIdRef.current = null
        }
        setGpsState(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable')
        setGpsError(err.message || 'Could not maintain live GPS tracking.')
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    )
  }, [])

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
    setTracking(false)
    setGpsState('stopped')
  }, [])

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current)
      }
    }
  }, [])

  const routeDistanceKm =
    devicePos && selected
      ? haversineDistanceKm(
          { latitude: devicePos.latitude, longitude: devicePos.longitude },
          { latitude: selected.latitude, longitude: selected.longitude }
        )
      : null

  return (
    <div className="flex flex-col gap-4">
      {/* Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-900">
        <span>
          <b>DEMO MAP:</b> Equipment, operator, farmer & booking pins show sample village coordinates. Your{' '}
          <b>Locate Me / Start GPS Tracking</b> button uses your <b>real device GPS</b>.
        </span>
        <Link href="/dashboard/map" className="font-semibold underline hover:text-amber-700">
          Open Production Map →
        </Link>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white/85 p-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIs3D(false)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              !is3D ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            2D Map
          </button>
          <button
            type="button"
            onClick={() => setIs3D(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              is3D ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            <Mountain className="h-3.5 w-3.5" />
            3D Terrain
          </button>

          <div className="mx-1 hidden h-5 w-px bg-stone-200 sm:block" />

          <div className="flex items-center gap-1.5 text-xs">
            <Layers className="h-3.5 w-3.5 text-emerald-700" />
            <select
              aria-label="Map layer"
              value={baseStyle}
              onChange={(e) => setBaseStyle(e.target.value as MapBaseStyle)}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-800 focus:border-emerald-600 focus:outline-none"
            >
              <option value="osm">Street (OSM)</option>
              <option value="satellite">Satellite (Esri)</option>
              <option value="hybrid">Hybrid (Esri)</option>
              <option value="terrain">Terrain (OpenTopo)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLocateOnce}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 transition"
          >
            <Crosshair className="h-3.5 w-3.5" />
            Locate Me
          </button>
          {!tracking ? (
            <button
              type="button"
              onClick={startTracking}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition"
            >
              <Play className="h-3.5 w-3.5" />
              Start GPS Tracking
            </button>
          ) : (
            <button
              type="button"
              onClick={stopTracking}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 transition"
            >
              <Square className="h-3.5 w-3.5" />
              Stop Tracking
            </button>
          )}
          <button
            type="button"
            onClick={() => mapRef.current?.flyTo({ center: DEMO_CENTER, zoom: 8.2, pitch: 0, bearing: 0 })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-700 hover:bg-stone-50"
            title="Reset map view"
          >
            <Compass className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* GPS Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-stone-600">
            GPS Status: <b className={GPS_LABELS[gpsState].color}>{GPS_LABELS[gpsState].label}</b>
          </span>
          {devicePos && (
            <span className="font-mono text-[11px] text-stone-700">
              {devicePos.latitude.toFixed(5)}, {devicePos.longitude.toFixed(5)} (±{Math.round(devicePos.accuracy)}m) ·{' '}
              {devicePos.updatedAt}
            </span>
          )}
        </div>
        <span className="text-[11px] text-stone-500">
          Showing <b className="text-stone-800">{filteredMarkers.length}</b> sample markers
        </span>
      </div>

      {gpsError && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{gpsError}</span>
        </div>
      )}

      {/* Map + Filter Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="relative h-[60vh] min-h-[430px] overflow-hidden rounded-3xl border border-black/10 bg-stone-200 shadow-sm lg:col-span-8 xl:col-span-9">
          <div ref={containerRef} className="h-full w-full" />

          {selected && (
            <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-80 rounded-2xl border border-black/10 bg-white/95 p-4 shadow-xl backdrop-blur">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase text-white"
                    style={{ backgroundColor: KIND_COLORS[selected.kind] }}
                  >
                    {selected.kind} · sample
                  </span>
                  <h3 className="mt-1.5 text-sm font-bold text-stone-900">{selected.title}</h3>
                  <p className="text-xs text-stone-600">{selected.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
                  aria-label="Close details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 space-y-1 text-[11px] text-stone-700">
                <p>
                  Status: <b className="capitalize">{selected.status}</b>
                </p>
                <p className="font-mono">
                  Coords: {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}
                </p>
                {routeDistanceKm !== null && showRoute && (
                  <div className="flex items-center justify-between pt-1">
                    <p className="flex items-center gap-1 font-semibold text-emerald-700">
                      <Navigation className="h-3 w-3" />
                      Direct distance: {routeDistanceKm} km
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowRoute(false)}
                      className="rounded border border-stone-300 px-1.5 py-0.5 text-[10px] text-stone-700 hover:bg-stone-100"
                    >
                      Clear Route
                    </button>
                  </div>
                )}
                {routeDistanceKm !== null && !showRoute && (
                  <button
                    type="button"
                    onClick={() => setShowRoute(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline"
                  >
                    <RouteIcon className="h-3 w-3" /> Show direct route
                  </button>
                )}
              </div>
              <Link
                href={selected.href}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition"
              >
                Open Module <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        <aside className="flex max-h-[60vh] min-h-[430px] flex-col gap-3 overflow-hidden rounded-3xl border border-black/10 bg-white/85 p-4 shadow-sm backdrop-blur lg:col-span-4 xl:col-span-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tractor, farmer, booking…"
              className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-8 pr-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {[
              { key: 'equipment' as const, label: 'Equipment', icon: Tractor },
              { key: 'operator' as const, label: 'Operators', icon: HardHat },
              { key: 'farmer' as const, label: 'Farmers', icon: Users },
              { key: 'booking' as const, label: 'Bookings', icon: Calendar },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilters((f) => ({ ...f, [key]: !f[key] }))}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium transition ${
                  filters[key]
                    ? 'border-emerald-600/40 bg-emerald-50 text-emerald-900'
                    : 'border-stone-200 bg-stone-50 text-stone-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {filteredMarkers.map((rec) => (
              <button
                key={`${rec.kind}-${rec.id}`}
                type="button"
                onClick={() => {
                  setSelected(rec)
                  setShowRoute(true)
                  mapRef.current?.flyTo({ center: [rec.longitude, rec.latitude], zoom: 12.5, duration: 650 })
                }}
                className="w-full rounded-xl border border-stone-200 bg-stone-50/70 p-2.5 text-left transition hover:border-emerald-500/50 hover:bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-stone-900">{rec.title}</span>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: KIND_COLORS[rec.kind] }}
                  />
                </div>
                <p className="mt-0.5 truncate text-[11px] text-stone-600">{rec.subtitle}</p>
                <p className="mt-0.5 font-mono text-[10px] text-stone-400">
                  {rec.latitude.toFixed(4)}, {rec.longitude.toFixed(4)}
                </p>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  )
}
