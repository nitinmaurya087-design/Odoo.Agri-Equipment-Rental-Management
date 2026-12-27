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
  RefreshCw,
  Search,
  Tractor,
  Users,
  HardHat,
  Briefcase,
  X,
  AlertCircle,
  ExternalLink,
  Square,
  Play,
  Compass,
  Calendar,
  Radio,
  Route as RouteIcon,
} from 'lucide-react'
import {
  MAP_TILE_PROVIDERS,
  createAccuracyCirclePolygon,
  haversineDistanceKm,
  type GpsState,
  type MapBaseStyle,
} from '@/lib/geo'
import type { MapMarkerRecord } from '@/app/api/map/locations/route'

const INDIA_CENTER: [number, number] = [78.9629, 22.5937]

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
    ...(is3D ? { terrain: { source: 'terrainDem', exaggeration: 1.5 } } : {}),
  }
}

const KIND_COLORS: Record<MapMarkerRecord['kind'], string> = {
  equipment: '#10b981',
  operator: '#06b6d4',
  farmer: '#f59e0b',
  booking: '#f43f5e',
  job: '#8b5cf6',
  field: '#22c55e',
}

const GPS_LABELS: Record<GpsState, { label: string; color: string }> = {
  permission_required: { label: 'Permission Required', color: 'text-slate-300' },
  connecting: { label: 'GPS Connecting...', color: 'text-amber-300' },
  active: { label: 'GPS Active', color: 'text-emerald-400' },
  unavailable: { label: 'GPS Unavailable', color: 'text-rose-300' },
  denied: { label: 'Permission Denied', color: 'text-rose-400' },
  stopped: { label: 'GPS Stopped', color: 'text-slate-400' },
}

export function FleetMapClient() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef<maplibregl.Marker[]>([])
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
    job: true,
  })

  const [records, setRecords] = useState<MapMarkerRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const [selected, setSelected] = useState<MapMarkerRecord | null>(null)
  const [showRoute, setShowRoute] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(false)

  const [gpsState, setGpsState] = useState<GpsState>('permission_required')
  const [gpsError, setGpsError] = useState<string | null>(null)
  const [devicePos, setDevicePos] = useState<{
    latitude: number
    longitude: number
    accuracy: number
    updatedAt: string
    source: 'live' | 'last_known'
  } | null>(null)
  const [tracking, setTracking] = useState(false)
  const [selectedOperatorId, setSelectedOperatorId] = useState<string>('')
  const selectedOperatorIdRef = useRef<string>('')
  const [syncStatus, setSyncStatus] = useState<string | null>(null)
  const hasCenteredOnLiveFixRef = useRef(false)
  const lastUserSyncRef = useRef(0)
  const lowAccFallbackTriedRef = useRef(false)
  const [permState, setPermState] = useState<'granted' | 'denied' | 'prompt' | 'unknown'>('unknown')
  const [secureCtx, setSecureCtx] = useState<boolean | null>(null)
  const [geoSupported, setGeoSupported] = useState<boolean | null>(null)
  const [lastGeoErrorCode, setLastGeoErrorCode] = useState<number | null>(null)
  const [myDbSyncStatus, setMyDbSyncStatus] = useState<string>('idle')
  const [lastSyncError, setLastSyncError] = useState<string | null>(null)

  useEffect(() => {
    const t = setTimeout(() => {
      setSecureCtx(window.isSecureContext)
      setGeoSupported(Boolean(navigator.geolocation))
    }, 0)
    if (!navigator.permissions?.query) return () => clearTimeout(t)
    let active = true
    navigator.permissions
      .query({ name: 'geolocation' as PermissionName })
      .then((res) => {
        if (!active) return
        setPermState(res.state as 'granted' | 'denied' | 'prompt')
        res.onchange = () => setPermState(res.state as 'granted' | 'denied' | 'prompt')
      })
      .catch(() => {})
    return () => {
      active = false
      clearTimeout(t)
    }
  }, [])

  const persistMyLocation = useCallback(
    async (payload: {
      action: 'update' | 'stop'
      latitude?: number
      longitude?: number
      accuracy_m?: number
    }) => {
      const now = Date.now()
      if (payload.action === 'update' && now - lastUserSyncRef.current < 5000) return
      lastUserSyncRef.current = now
      try {
        const res = await fetch('/api/map/my-location', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (res.ok) {
          setMyDbSyncStatus(payload.action === 'stop' ? 'stopped (offline)' : `synced ${new Date().toLocaleTimeString('en-IN')}`)
          setLastSyncError(null)
        } else {
          const json = await res.json().catch(() => ({}))
          setMyDbSyncStatus(`error (HTTP ${res.status})`)
          setLastSyncError(json.error || `HTTP ${res.status}`)
        }
      } catch {
        setMyDbSyncStatus('network error')
        setLastSyncError('Network error syncing location to server.')
      }
    },
    []
  )

  useEffect(() => {
    selectedOperatorIdRef.current = selectedOperatorId
  }, [selectedOperatorId])

  const isValidCoords = (lat: number, lng: number) =>
    Number.isFinite(lat) && lat >= -90 && lat <= 90 && Number.isFinite(lng) && lng >= -180 && lng <= 180

  const persistOperatorLocation = useCallback(
    async (
      operatorId: string,
      payload:
        | { action: 'update'; latitude: number; longitude: number; accuracy_m: number }
        | { action: 'stop' }
    ) => {
      try {
        const res = await fetch('/api/map/location', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ operator_id: operatorId, ...payload }),
        })
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null
          setSyncStatus(body?.error || 'Failed to sync location to database.')
          return
        }
        setSyncStatus(payload.action === 'stop' ? 'Tracking stopped & synced.' : 'Synced to PostgreSQL.')
      } catch {
        setSyncStatus('Network error while syncing GPS location.')
      }
    },
    []
  )

  const fetchLocations = useCallback(async () => {
    setLoading(true)
    setApiError(null)
    try {
      const res = await fetch('/api/map/locations')
      const json = await res.json()
      if (!res.ok) {
        setApiError(json.error || 'Could not load map locations from backend.')
        setRecords([])
        return
      }
      setRecords(Array.isArray(json.data) ? json.data : [])
    } catch {
      setApiError('Unable to reach map locations API.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchLocations()
    }, 0)
    return () => clearTimeout(t)
  }, [fetchLocations])

  // Secure polling fallback for fleet updates (30s interval when enabled)
  useEffect(() => {
    if (!autoRefresh) return
    const id = setInterval(() => {
      void fetchLocations()
    }, 30_000)
    return () => clearInterval(id)
  }, [autoRefresh, fetchLocations])

  // Initialize MapLibre once
  useEffect(() => {
    const el = containerRef.current
    if (!el || mapRef.current) return
    if (typeof window !== 'undefined' && typeof maplibregl.setWorkerUrl === 'function') {
      maplibregl.setWorkerUrl('/maplibre-gl-worker.js')
    }
    const map = new maplibregl.Map({
      container: el,
      style: buildStyle('osm', false),
      center: INDIA_CENTER,
      zoom: 4.5,
      pitch: 0,
      bearing: 0,
      maxPitch: 75,
    })

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right')
    mapRef.current = map

    return () => {
      markersRef.current.forEach((m) => m.remove())
      markersRef.current = []
      userMarkerRef.current?.remove()
      userMarkerRef.current = null
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Update base style & 2D/3D terrain dynamically
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    map.setStyle(buildStyle(baseStyle, is3D))
    map.easeTo({
      pitch: is3D ? 58 : 0,
      bearing: is3D ? -18 : 0,
      duration: 650,
    })
  }, [baseStyle, is3D])

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase()
    return records.filter((r) => {
      if (r.kind !== 'field' && !filters[r.kind]) return false
      if (!q) return true
      return r.title.toLowerCase().includes(q) || r.subtitle.toLowerCase().includes(q)
    })
  }, [records, filters, search])

  const plottedRecords = useMemo(
    () => filteredRecords.filter((r) => r.latitude !== null && r.longitude !== null),
    [filteredRecords]
  )
  const unmappedRecords = useMemo(
    () => filteredRecords.filter((r) => r.latitude === null || r.longitude === null),
    [filteredRecords]
  )

  // Render crisp, guaranteed-visible MapLibre Marker pins (works across all 2D/3D styles without glyph servers)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    plottedRecords.forEach((rec) => {
      const isSelected = selected?.id === rec.id && selected?.kind === rec.kind
      const el = document.createElement('button')
      el.type = 'button'
      el.title = `${rec.title} (${rec.kind})`
      el.setAttribute('aria-label', rec.title)
      el.style.width = isSelected ? '24px' : '16px'
      el.style.height = isSelected ? '24px' : '16px'
      el.style.borderRadius = '9999px'
      el.style.backgroundColor = KIND_COLORS[rec.kind]
      el.style.border = isSelected ? '3px solid #ffffff' : '2.5px solid #ffffff'
      el.style.boxShadow = isSelected
        ? '0 0 0 6px rgba(16,185,129,0.42), 0 6px 14px rgba(0,0,0,0.45)'
        : '0 3px 10px rgba(0,0,0,0.45)'
      el.style.cursor = 'pointer'
      el.addEventListener('click', (ev) => {
        ev.stopPropagation()
        setSelected(rec)
        setShowRoute(true)
        map.flyTo({
          center: [rec.longitude as number, rec.latitude as number],
          zoom: Math.max(map.getZoom(), 13),
          duration: 650,
        })
      })

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([rec.longitude as number, rec.latitude as number])
        .addTo(map)
      markersRef.current.push(marker)
    })

    return () => {
      markersRef.current.forEach((m) => m.remove())
      markersRef.current = []
    }
  }, [plottedRecords, selected])

  // Render real device GPS marker + accuracy circle + straight-line route to selected marker
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const syncOverlays = () => {
      if (!map.isStyleLoaded()) return

      // Device marker
      if (devicePos) {
        const labelText =
          devicePos.source === 'live'
            ? 'Your live GPS location'
            : 'Last known browser GPS location'
        if (!userMarkerRef.current) {
          const dot = document.createElement('div')
          dot.title = labelText
          dot.setAttribute('aria-label', labelText)
          dot.style.width = '18px'
          dot.style.height = '18px'
          dot.style.borderRadius = '9999px'
          dot.style.backgroundColor = devicePos.source === 'live' ? '#2563eb' : '#64748b'
          dot.style.border = '3px solid #ffffff'
          dot.style.boxShadow =
            devicePos.source === 'live'
              ? '0 0 0 7px rgba(37,99,235,0.32), 0 4px 12px rgba(0,0,0,0.4)'
              : '0 0 0 5px rgba(100,116,139,0.28)'
          userMarkerRef.current = new maplibregl.Marker({ element: dot })
            .setLngLat([devicePos.longitude, devicePos.latitude])
            .addTo(map)
        } else {
          const el = userMarkerRef.current.getElement()
          el.title = labelText
          el.setAttribute('aria-label', labelText)
          el.style.backgroundColor = devicePos.source === 'live' ? '#2563eb' : '#64748b'
          userMarkerRef.current.setLngLat([devicePos.longitude, devicePos.latitude])
        }

        const circleGeo = createAccuracyCirclePolygon(
          { latitude: devicePos.latitude, longitude: devicePos.longitude },
          Math.max(5, devicePos.accuracy)
        )
        const existingSrc = map.getSource('gps-accuracy') as maplibregl.GeoJSONSource | undefined
        if (existingSrc) {
          existingSrc.setData(circleGeo)
        } else {
          map.addSource('gps-accuracy', { type: 'geojson', data: circleGeo })
          map.addLayer({
            id: 'gps-accuracy-fill',
            type: 'fill',
            source: 'gps-accuracy',
            paint: { 'fill-color': '#3b82f6', 'fill-opacity': 0.14 },
          })
          map.addLayer({
            id: 'gps-accuracy-line',
            type: 'line',
            source: 'gps-accuracy',
            paint: { 'line-color': '#60a5fa', 'line-width': 1.5 },
          })
        }
      }

      // Direct route line between device GPS and selected marker
      const hasRoute =
        showRoute && devicePos && selected && selected.latitude !== null && selected.longitude !== null
      const routeData: GeoJSON.FeatureCollection = hasRoute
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
                    [selected.longitude as number, selected.latitude as number],
                  ],
                },
              },
            ],
          }
        : { type: 'FeatureCollection', features: [] }

      const routeSrc = map.getSource('gps-route') as maplibregl.GeoJSONSource | undefined
      if (routeSrc) {
        routeSrc.setData(routeData)
      } else {
        map.addSource('gps-route', { type: 'geojson', data: routeData })
        map.addLayer({
          id: 'gps-route-line',
          type: 'line',
          source: 'gps-route',
          paint: { 'line-color': '#10b981', 'line-width': 3, 'line-dasharray': [2, 2] },
        })
      }
    }

    if (map.isStyleLoaded()) {
      syncOverlays()
    } else {
      map.once('styledata', syncOverlays)
    }
  }, [devicePos, selected, showRoute, baseStyle, is3D])

  const formatGeoError = (err: GeolocationPositionError) => {
    if (err.code === err.PERMISSION_DENIED) {
      return {
        state: 'denied' as GpsState,
        message: 'Location permission denied. Enable location access in your browser settings.',
      }
    }
    if (err.code === err.TIMEOUT) {
      return {
        state: 'unavailable' as GpsState,
        message: 'GPS request timed out. Try moving outdoors or retrying.',
      }
    }
    return {
      state: 'unavailable' as GpsState,
      message: 'Device location is currently unavailable.',
    }
  }

  const handleLocateOnce = useCallback(() => {
    setGpsError(null)
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGpsState('unavailable')
      setGpsError('Geolocation is not supported by this browser/device.')
      return
    }
    if (!window.isSecureContext) {
      setGpsState('unavailable')
      setGpsError('Device GPS requires HTTPS (or localhost).')
      return
    }

    setGpsState('connecting')
    setLastGeoErrorCode(null)
    const onSuccess = (pos: GeolocationPosition) => {
      const { latitude, longitude, accuracy } = pos.coords
      if (!isValidCoords(latitude, longitude)) {
        setGpsState('unavailable')
        setGpsError('Browser returned invalid GPS coordinates.')
        return
      }
      const next = {
        latitude,
        longitude,
        accuracy: Number.isFinite(accuracy) ? accuracy : 0,
        updatedAt: new Date(pos.timestamp).toLocaleTimeString('en-IN'),
        source: 'live' as const,
      }
      setDevicePos(next)
      setGpsState('active')
      setGpsError(null)
      mapRef.current?.flyTo({
        center: [next.longitude, next.latitude],
        zoom: 14,
        duration: 850,
      })
      void persistMyLocation({
        action: 'update',
        latitude: next.latitude,
        longitude: next.longitude,
        accuracy_m: next.accuracy,
      })
      if (selectedOperatorIdRef.current) {
        void persistOperatorLocation(selectedOperatorIdRef.current, {
          action: 'update',
          latitude: next.latitude,
          longitude: next.longitude,
          accuracy_m: next.accuracy,
        })
      }
    }
    const onError = (err: GeolocationPositionError, isFallback: boolean) => {
      setLastGeoErrorCode(err.code)
      // Two-stage fallback: retry once with low-accuracy network/Wi-Fi location on TIMEOUT or UNAVAILABLE
      if (!isFallback && (err.code === err.TIMEOUT || err.code === err.POSITION_UNAVAILABLE)) {
        navigator.geolocation.getCurrentPosition(
          onSuccess,
          (fallbackErr) => onError(fallbackErr, true),
          { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }
        )
        return
      }
      const { state, message } = formatGeoError(err)
      setGpsState(state)
      setGpsError(message)
    }
    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err) => onError(err, false),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
    )
  }, [persistMyLocation, persistOperatorLocation])

  const startTracking = useCallback(() => {
    setGpsError(null)
    setSyncStatus(null)
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGpsState('unavailable')
      setGpsError('Geolocation is not supported by this browser.')
      return
    }
    if (!window.isSecureContext) {
      setGpsState('unavailable')
      setGpsError('Live GPS tracking requires HTTPS (or localhost).')
      return
    }
    if (watchIdRef.current !== null) return
    hasCenteredOnLiveFixRef.current = false
    lowAccFallbackTriedRef.current = false
    setLastGeoErrorCode(null)
    setGpsState('connecting')
    setTracking(true)

    const attachWatcher = (highAccuracy: boolean) => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current)
        watchIdRef.current = null
      }
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords
          if (!isValidCoords(latitude, longitude)) {
            setGpsState('unavailable')
            setGpsError('Received invalid GPS coordinates from browser.')
            return
          }
          const next = {
            latitude,
            longitude,
            accuracy: Number.isFinite(accuracy) ? accuracy : 0,
            updatedAt: new Date(pos.timestamp).toLocaleTimeString('en-IN'),
            source: 'live' as const,
          }
          setDevicePos(next)
          setGpsState('active')
          setGpsError(null)
          if (!hasCenteredOnLiveFixRef.current) {
            hasCenteredOnLiveFixRef.current = true
            mapRef.current?.flyTo({
              center: [next.longitude, next.latitude],
              zoom: 14,
              duration: 850,
            })
          }
          void persistMyLocation({
            action: 'update',
            latitude: next.latitude,
            longitude: next.longitude,
            accuracy_m: next.accuracy,
          })
          if (selectedOperatorIdRef.current) {
            void persistOperatorLocation(selectedOperatorIdRef.current, {
              action: 'update',
              latitude: next.latitude,
              longitude: next.longitude,
              accuracy_m: next.accuracy,
            })
          }
        },
        (err) => {
          setLastGeoErrorCode(err.code)
          if (
            highAccuracy &&
            !lowAccFallbackTriedRef.current &&
            (err.code === err.TIMEOUT || err.code === err.POSITION_UNAVAILABLE)
          ) {
            lowAccFallbackTriedRef.current = true
            attachWatcher(false)
            return
          }
          setTracking(false)
          if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current)
            watchIdRef.current = null
          }
          const { state, message } = formatGeoError(err)
          setGpsState(state)
          setGpsError(message)
        },
        highAccuracy
          ? { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
          : { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }
      )
    }

    attachWatcher(true)
  }, [persistMyLocation, persistOperatorLocation])

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
    setTracking(false)
    setGpsState('stopped')
    setDevicePos((prev) => (prev ? { ...prev, source: 'last_known' } : null))
    void persistMyLocation({ action: 'stop' })
    if (selectedOperatorIdRef.current) {
      void persistOperatorLocation(selectedOperatorIdRef.current, { action: 'stop' })
    }
  }, [persistMyLocation, persistOperatorLocation])

  // Load authenticated user's latest saved position on mount (never labeled live unless fresh)
  useEffect(() => {
    let active = true
    fetch('/api/map/my-location', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.data) return
        const d = json.data as {
          latitude: number
          longitude: number
          accuracy_m: number | null
          tracking_status: 'live' | 'stale' | 'offline'
          updated_at: string
        }
        if (!isValidCoords(d.latitude, d.longitude)) return
        setDevicePos((curr) =>
          curr
            ? curr
            : {
                latitude: d.latitude,
                longitude: d.longitude,
                accuracy: d.accuracy_m ?? 0,
                updatedAt: new Date(d.updated_at).toLocaleTimeString('en-IN'),
                source: 'last_known',
              }
        )
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current)
      }
    }
  }, [])

  const routeDistanceKm =
    devicePos && selected && selected.latitude !== null && selected.longitude !== null
      ? haversineDistanceKm(
          { latitude: devicePos.latitude, longitude: devicePos.longitude },
          { latitude: selected.latitude, longitude: selected.longitude }
        )
      : null

  return (
    <div className="flex flex-col gap-4">
      {/* Top Toolbar */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIs3D(false)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              !is3D ? 'bg-emerald-500 text-slate-950' : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            2D Map
          </button>
          <button
            type="button"
            onClick={() => setIs3D(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              is3D ? 'bg-emerald-500 text-slate-950' : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Mountain className="h-3.5 w-3.5" />
            3D Terrain
          </button>

          <div className="mx-1 h-5 w-px bg-white/10 hidden sm:block" />

          <div className="flex items-center gap-1.5 text-xs">
            <Layers className="h-3.5 w-3.5 text-emerald-400" />
            <select
              aria-label="Map layer"
              value={baseStyle}
              onChange={(e) => setBaseStyle(e.target.value as MapBaseStyle)}
              className="rounded-lg border border-white/10 bg-[#0d1424] px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-400 focus:outline-none"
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition"
          >
            <Crosshair className="h-3.5 w-3.5" />
            Locate Me
          </button>
          {!tracking ? (
            <button
              type="button"
              onClick={startTracking}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
            >
              <Play className="h-3.5 w-3.5" />
              Start GPS Tracking
            </button>
          ) : (
            <button
              type="button"
              onClick={stopTracking}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition"
            >
              <Square className="h-3.5 w-3.5" />
              Stop Tracking
            </button>
          )}
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              autoRefresh
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
            title="Toggle 30-second live polling refresh"
          >
            <Radio className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-pulse text-emerald-400' : ''}`} />
            {autoRefresh ? 'Live 30s' : 'Auto Off'}
          </button>
          <button
            type="button"
            onClick={() => void fetchLocations()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10"
            title="Refresh DB locations"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.flyTo({ center: INDIA_CENTER, zoom: 4.5, pitch: 0, bearing: 0 })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10"
            title="Reset view to India"
          >
            <Compass className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Status Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-slate-400">
            GPS Status: <b className={GPS_LABELS[gpsState].color}>{GPS_LABELS[gpsState].label}</b>
          </span>
          {devicePos && (
            <span className="font-mono text-[11px] text-slate-300">
              <b className={devicePos.source === 'live' ? 'text-cyan-300 mr-1' : 'text-slate-400 mr-1'}>
                [{devicePos.source === 'live' ? 'LIVE GPS' : 'LAST KNOWN'}]
              </b>
              {devicePos.latitude.toFixed(5)}, {devicePos.longitude.toFixed(5)} (±{Math.round(devicePos.accuracy)}m) · {devicePos.updatedAt}
            </span>
          )}
          {syncStatus && <span className="text-[11px] text-emerald-300">{syncStatus}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          <select
            aria-label="Sync GPS to operator"
            value={selectedOperatorId}
            onChange={(e) => setSelectedOperatorId(e.target.value)}
            className="rounded-lg border border-white/10 bg-[#0d1424] px-2 py-1 text-[11px] text-slate-200 focus:border-emerald-400 focus:outline-none"
          >
            <option value="">My Account Live GPS (auto DB sync)</option>
            {records
              .filter((r) => r.kind === 'operator')
              .map((op) => (
                <option key={op.id} value={op.id}>
                  Sync DB: {op.title}
                </option>
              ))}
          </select>
          <span>
            Mapped: <b className="text-emerald-400">{plottedRecords.length}</b> · Without coords:{' '}
            <b className="text-amber-300">{unmappedRecords.length}</b>
          </span>
        </div>
      </div>

      {(gpsError || apiError) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
            <span>{gpsError || apiError}</span>
          </div>
          {gpsError && (
            <button
              type="button"
              onClick={handleLocateOnce}
              className="rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-500/30 transition"
            >
              Retry GPS
            </button>
          )}
        </div>
      )}

      <details className="rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-[11px] text-slate-400">
        <summary className="cursor-pointer font-medium text-slate-300 hover:text-white">
          GPS Diagnostics
        </summary>
        <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-4 font-mono text-[10px]">
          <span>Secure context: <b className="text-slate-200">{secureCtx === null ? '—' : secureCtx ? 'YES' : 'NO'}</b></span>
          <span>Geolocation API: <b className="text-slate-200">{geoSupported === null ? '—' : geoSupported ? 'YES' : 'NO'}</b></span>
          <span>Permission: <b className="text-slate-200 uppercase">{permState}</b></span>
          <span>State: <b className="text-slate-200">{gpsState}</b></span>
          <span>Last error code: <b className="text-slate-200">{lastGeoErrorCode ?? 'none'}</b></span>
          <span>Accuracy: <b className="text-slate-200">{devicePos ? `±${Math.round(devicePos.accuracy)}m` : '—'}</b></span>
          <span>Last fix: <b className="text-slate-200">{devicePos?.updatedAt || '—'}</b></span>
          <span>DB sync: <b className="text-slate-200">{myDbSyncStatus}{lastSyncError ? ` (${lastSyncError})` : ''}</b></span>
        </div>
        <p className="mt-1.5 text-[10px] text-slate-500">
          Note: High-accuracy GPS falls back once to network/Wi-Fi location if indoor lock times out. Mobile browsers pause GPS when backgrounded.
        </p>
      </details>

      {/* Main Map + Side Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="relative h-[58vh] min-h-[420px] overflow-hidden rounded-3xl border border-white/10 bg-[#080d18] lg:col-span-8 xl:col-span-9">
          <div ref={containerRef} className="h-full w-full" />

          {/* Selected Marker Floating Card */}
          {selected && (
            <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-80 rounded-2xl border border-white/15 bg-[#080d18]/92 p-4 backdrop-blur-xl shadow-2xl">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-950"
                    style={{ backgroundColor: KIND_COLORS[selected.kind] }}
                  >
                    {selected.kind}
                  </span>
                  <h3 className="mt-1.5 text-sm font-bold text-white">{selected.title}</h3>
                  <p className="text-xs text-slate-400">{selected.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                  aria-label="Close details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 space-y-1 text-[11px] text-slate-300">
                <p>Status: <b className="text-white capitalize">{selected.status}</b></p>
                {selected.latitude !== null && selected.longitude !== null && (
                  <p className="font-mono">
                    Coords: {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}
                  </p>
                )}
                {routeDistanceKm !== null && showRoute && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <p className="flex items-center gap-1 text-emerald-300 font-semibold">
                      <Navigation className="h-3 w-3" />
                      Direct distance: {routeDistanceKm} km
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowRoute(false)}
                      className="rounded-md border border-white/15 px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-white/10"
                    >
                      Clear Route
                    </button>
                  </div>
                )}
                {routeDistanceKm !== null && !showRoute && (
                  <button
                    type="button"
                    onClick={() => setShowRoute(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 hover:text-emerald-200"
                  >
                    <RouteIcon className="h-3 w-3" /> Show direct route
                  </button>
                )}
                {routeDistanceKm !== null && (
                  <p className="text-[10px] text-slate-500">
                    Straight-line estimate. Configure a routing provider for road ETA.
                  </p>
                )}
              </div>
              <Link
                href={selected.href}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                Open Record <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Filters & Locations Sidebar */}
        <aside className="glass-card flex flex-col gap-4 rounded-3xl p-4 lg:col-span-4 xl:col-span-3 max-h-[58vh] min-h-[420px] overflow-hidden">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search equipment, operator, job..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {[
              { key: 'equipment' as const, label: 'Equipment', icon: Tractor },
              { key: 'operator' as const, label: 'Operators', icon: HardHat },
              { key: 'farmer' as const, label: 'Farmers', icon: Users },
              { key: 'booking' as const, label: 'Bookings', icon: Calendar },
              { key: 'job' as const, label: 'Field Jobs', icon: Briefcase },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilters((f) => ({ ...f, [key]: !f[key] }))}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium transition ${
                  filters[key]
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/10 bg-white/[0.03] text-slate-400'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {loading ? (
              <p className="py-8 text-center text-xs text-slate-400">Loading database locations...</p>
            ) : filteredRecords.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No records found. Add real coordinates in Neon DB to plot fleet markers.
              </p>
            ) : (
              filteredRecords.map((rec) => {
                const hasCoords = rec.latitude !== null && rec.longitude !== null
                return (
                  <button
                    key={`${rec.kind}-${rec.id}`}
                    type="button"
                    onClick={() => {
                      setSelected(rec)
                      if (hasCoords && mapRef.current) {
                        mapRef.current.flyTo({
                          center: [rec.longitude as number, rec.latitude as number],
                          zoom: 13,
                        })
                      }
                    }}
                    className="w-full rounded-xl border border-white/[0.07] bg-white/[0.03] p-2.5 text-left hover:border-emerald-500/35 hover:bg-white/[0.06] transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-white">{rec.title}</span>
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: hasCoords ? KIND_COLORS[rec.kind] : '#475569' }}
                      />
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">{rec.subtitle}</p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {hasCoords ? `${rec.latitude?.toFixed(4)}, ${rec.longitude?.toFixed(4)}` : 'Location unavailable'}
                    </p>
                  </button>
                )
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
