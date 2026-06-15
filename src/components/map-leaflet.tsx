'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  Polyline,
  Polygon,
  CircleMarker,
  Popup,
  useMap,
  useMapEvents,
  FeatureGroup,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Moon,
  Map,
  Satellite,
  Mountain,
  Pencil,
  X,
  CheckCircle,
  MousePointer2,
  Trophy,
  Maximize2,
  Locate,
  Home,
  Layers,
  MapPinned,
  Navigation,
  Route,
  Shield,
  Sparkles,
  Upload,
  Play,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  fetchTerritories,
  formatArea,
  formatDate,
  Territory,
} from '@/lib/territories';
import {
  fetchSponsorZones,
  SponsorZone,
  SPONSOR_BRAND_COLORS,
} from '@/lib/sponsor-zones';
import SponsorModal from './sponsor-modal';
import ShareCard from './share-card';
import { claimTerritory } from '@/lib/territory-api';
import GPXUpload from './gpx-upload';
import { toast } from 'sonner';
import { getUserColor } from '@/lib/user-colors';
import {
  calculatePolygonArea,
  haversineDistance,
  coordsToGeoJSONPolygon,
} from '@/lib/geometry';
import { useAuth } from '@/lib/auth-context';
import {
  getInitialMapView,
  saveLastLocation,
} from '@/lib/map-location';
import { DemoRunLayer, DEMO_POINT_COUNT, type DemoRunHandle, type DemoRunState } from './demo-run';
import { territoryBelongsToUser } from '@/lib/local-territories';

// Leaflet tile providers (no API key needed)
const MAP_TILES = {
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
  },
  streets: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    subdomains: 'abc',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Tiles &copy; Esri - Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
    subdomains: '',
  },
  outdoors: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution:
      'Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; OpenTopoMap (CC-BY-SA)',
    subdomains: 'abc',
  },
};

type StyleKey = keyof typeof MAP_TILES;
type LocationState = 'locating' | 'found' | 'unavailable';

interface StyleOption {
  id: StyleKey;
  label: string;
  icon: typeof Moon;
}

const STYLE_OPTIONS: StyleOption[] = [
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'streets', label: 'Streets', icon: Map },
  { id: 'satellite', label: 'Satellite', icon: Satellite },
  { id: 'outdoors', label: 'Outdoors', icon: Mountain },
];

// Draw mode constants
const CLOSE_THRESHOLD = 50; // meters
const LINE_COLOR = '#22c55e'; // green
const GHOST_COLOR = '#86efac'; // light green
const DEFAULT_CENTER: [number, number] = [20, 0];
const DEFAULT_ZOOM = 2;
const LOCATION_ZOOM = 15;

// Helper to convert [lng, lat] to [lat, lng] for Leaflet
function toLeafletCoords(coords: [number, number]): [number, number] {
  return [coords[1], coords[0]];
}

// Helper to convert array of [lng, lat] to array of [lat, lng]
function toLeafletCoordsArray(
  coords: [number, number][]
): [number, number][] {
  return coords.map(toLeafletCoords);
}

// Convert GeoJSON coordinates [lng, lat] to Leaflet [lat, lng]
function geoJSONCoordsToLeaflet(
  geoCoords: number[][] | number[][][]
): [number, number][] | [number, number][][] {
  if (geoCoords.length === 0) return [];
  if (typeof geoCoords[0][0] === 'number') {
    return (geoCoords as number[][]).map((c) => [c[1], c[0]] as [number, number]);
  }
  return (geoCoords as number[][][]).map((ring) =>
    ring.map((c) => [c[1], c[0]] as [number, number])
  );
}

function getTerritoryBounds(territory: Territory): L.LatLngBounds | null {
  const ring = getTerritoryRing(territory);
  if (!ring?.length) return null;

  const latLngs = ring.map((coord) => L.latLng(coord[1], coord[0]));
  return L.latLngBounds(latLngs);
}

function getTerritoryRing(territory: Territory): [number, number][] | null {
  let geojson = territory.geojson;
  if (typeof geojson === 'string') {
    try {
      geojson = JSON.parse(geojson) as GeoJSON.Polygon;
    } catch {
      return null;
    }
  }
  const ring = geojson?.coordinates?.[0];
  if (!ring?.length) return null;
  return ring as [number, number][];
}

function territoryRingToLeaflet(territory: Territory): [number, number][] {
  const ring = getTerritoryRing(territory);
  if (!ring) return [];
  return toLeafletCoordsArray(ring);
}

function focusTerritoryOnMap(map: L.Map, territory: Territory): void {
  const bounds = getTerritoryBounds(territory);
  if (!bounds) {
    map.flyTo([territory.center_lat, territory.center_lng], 18, { duration: 1.2 });
    return;
  }

  map.fitBounds(bounds, { padding: [64, 64], maxZoom: 20, animate: true });

  // Small claims (e.g. < 500 m²) need extra zoom to see the shape
  window.setTimeout(() => {
    if (territory.area > 0 && territory.area < 500) {
      const targetZoom = Math.min(20, map.getBoundsZoom(bounds, false, L.point(64, 64)) + 1);
      map.setView(bounds.getCenter(), Math.max(targetZoom, 18), { animate: true });
    }
  }, 400);
}

interface HighlightedTerritoryProps {
  territory: Territory;
}

function HighlightedTerritory({ territory }: HighlightedTerritoryProps) {
  const positions = territoryRingToLeaflet(territory);
  if (positions.length < 3) return null;

  const color = getUserColor(territory.user_id);

  return (
    <>
      <Polygon
        positions={positions}
        pathOptions={{
          color: '#ffffff',
          weight: 4,
          opacity: 1,
          fillColor: color,
          fillOpacity: 0.55,
        }}
      />
      <CircleMarker
        center={[territory.center_lat, territory.center_lng]}
        radius={6}
        pathOptions={{
          color: '#ffffff',
          weight: 2,
          fillColor: color,
          fillOpacity: 1,
        }}
      />
    </>
  );
}

// Fullscreen hook
function useFullscreen() {
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(console.error);
    } else {
      document.exitFullscreen().catch(console.error);
    }
  }, []);

  return { toggleFullscreen };
}

// Map events handler for draw mode
interface MapEventsHandlerProps {
  drawMode: boolean;
  showPreview: boolean;
  onMapClick: (lat: number, lng: number) => void;
}

function MapEventsHandler({
  drawMode,
  showPreview,
  onMapClick,
}: MapEventsHandlerProps) {
  useMapEvents({
    click: (e) => {
      if (drawMode && !showPreview) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });

  // Update cursor based on draw mode
  const map = useMap();
  useEffect(() => {
    if (drawMode) {
      map.getContainer().style.cursor = 'crosshair';
    } else {
      map.getContainer().style.cursor = '';
    }
  }, [drawMode, map]);

  return null;
}

function AutoLocate({
  onLocationStateChange,
  hasSavedLocation,
}: {
  onLocationStateChange: (state: LocationState) => void;
  hasSavedLocation: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      onLocationStateChange(hasSavedLocation ? 'found' : 'unavailable');
      return;
    }

    if (!hasSavedLocation) {
      onLocationStateChange('locating');
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        saveLastLocation(latitude, longitude);
        map.setView([latitude, longitude], LOCATION_ZOOM);
        onLocationStateChange('found');
      },
      () => {
        onLocationStateChange(hasSavedLocation ? 'found' : 'unavailable');
      },
      { enableHighAccuracy: true, maximumAge: 600_000, timeout: 15_000 }
    );
  }, [hasSavedLocation, map, onLocationStateChange]);

  return null;
}

// Geolocation hook using mapRef (avoids useMap outside MapContainer)
function useMapGeolocation(
  mapRef: React.RefObject<L.Map | null>,
  onLocationFound: () => void
) {
  const handleGeolocate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      toast.error('Geolocation not supported');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        saveLastLocation(latitude, longitude);
        mapRef.current?.flyTo([latitude, longitude], LOCATION_ZOOM);
        onLocationFound();
        toast.success('Location found', {
          description: `Centered on ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        });
      },
      (error) => {
        toast.error('Location error', { description: error.message });
      },
      { enableHighAccuracy: true, maximumAge: 600_000, timeout: 15_000 }
    );
  }, [mapRef, onLocationFound]);

  return { handleGeolocate };
}

// Territory GeoJSON layer component
interface TerritoryLayerProps {
  territories: Territory[];
  drawMode: boolean;
  highlightId?: string | null;
  onTerritoryClick: (territory: Territory) => void;
}

function TerritoryLayer({
  territories,
  drawMode,
  highlightId,
  onTerritoryClick,
}: TerritoryLayerProps) {
  const map = useMap();

  const geojsonData: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: territories.flatMap((t) => {
      const ring = getTerritoryRing(t);
      if (!ring) return [];
      return [
        {
          type: 'Feature' as const,
          id: t.id,
          properties: {
            id: t.id,
            user_id: t.user_id,
            username: t.username,
            display_name: t.display_name,
            area: t.area,
            created_at: t.created_at,
            color: getUserColor(t.user_id),
          },
          geometry: {
            type: 'Polygon' as const,
            coordinates: [ring],
          },
        },
      ];
    }),
  };

  const onEachFeature = useCallback(
    (feature: GeoJSON.Feature, layer: L.Layer) => {
      layer.on('click', () => {
        if (!drawMode) {
          const territory = territories.find((t) => t.id === feature.properties?.id);
          if (territory) {
            onTerritoryClick(territory);
          }
        }
      });

      layer.on('mouseover', () => {
        if (!drawMode) {
          map.getContainer().style.cursor = 'pointer';
        }
      });

      layer.on('mouseout', () => {
        if (!drawMode) {
          map.getContainer().style.cursor = '';
        }
      });
    },
    [drawMode, map, territories, onTerritoryClick]
  );

  const style = useCallback(
    (feature: GeoJSON.Feature | undefined) => {
      if (!feature?.properties) return {};
      const color = feature.properties.color || LINE_COLOR;
      const isHighlighted = highlightId === feature.properties.id;
      return {
        fillColor: color,
        fillOpacity: isHighlighted ? 0.55 : 0.4,
        color: isHighlighted ? '#ffffff' : color,
        weight: isHighlighted ? 4 : 2,
        opacity: 0.95,
      };
    },
    [highlightId]
  );

  return (
    <GeoJSON
      data={geojsonData}
      style={style}
      onEachFeature={onEachFeature}
    />
  );
}

// Sponsor zone GeoJSON layer component
interface SponsorLayerProps {
  sponsorZones: SponsorZone[];
  drawMode: boolean;
  onSponsorClick: (zone: SponsorZone) => void;
}

function SponsorLayer({
  sponsorZones,
  drawMode,
  onSponsorClick,
}: SponsorLayerProps) {
  const map = useMap();

  const geojsonData: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: sponsorZones.map((s) => ({
      type: 'Feature',
      id: s.id,
      properties: {
        id: s.id,
        brand_name: s.brand_name,
        brand_logo_url: s.brand_logo_url || '',
        coupon_code: s.coupon_code,
        coupon_description: s.coupon_description,
        color: SPONSOR_BRAND_COLORS[s.brand_name] || '#888888',
      },
      geometry: s.geojson,
    })),
  };

  const onEachFeature = useCallback(
    (feature: GeoJSON.Feature, layer: L.Layer) => {
      layer.on('click', () => {
        if (!drawMode) {
          const zone = sponsorZones.find((z) => z.id === feature.properties?.id);
          if (zone) {
            onSponsorClick(zone);
          }
        }
      });

      layer.on('mouseover', () => {
        if (!drawMode) {
          map.getContainer().style.cursor = 'pointer';
        }
      });

      layer.on('mouseout', () => {
        if (!drawMode) {
          map.getContainer().style.cursor = '';
        }
      });
    },
    [drawMode, map, sponsorZones, onSponsorClick]
  );

  const style = useCallback(
    (feature: GeoJSON.Feature | undefined) => {
      if (!feature?.properties) return {};
      const color = feature.properties.color || '#888888';
      return {
        fillColor: color,
        fillOpacity: 0.25,
        color: color,
        weight: 2,
        opacity: 0.8,
        dashArray: '3, 2',
      };
    },
    []
  );

  return (
    <GeoJSON
      data={geojsonData}
      style={style}
      onEachFeature={onEachFeature}
    />
  );
}

// Draw mode layer component
interface DrawLayerProps {
  drawPoints: [number, number][];
  ghostPoint: [number, number] | null;
  showPreview: boolean;
  previewPolygon: [number, number][];
  userColor: string;
}

function DrawLayer({
  drawPoints,
  ghostPoint,
  showPreview,
  previewPolygon,
  userColor,
}: DrawLayerProps) {
  const map = useMap();

  // Fit bounds when drawing starts
  useEffect(() => {
    if (drawPoints.length > 0) {
      const leafletPoints = toLeafletCoordsArray(drawPoints);
      if (leafletPoints.length === 1) {
        map.setView(leafletPoints[0], 15);
      } else if (leafletPoints.length > 1) {
        const bounds = L.latLngBounds(leafletPoints);
        map.fitBounds(bounds, { padding: [50, 50] });
      }
    }
  }, [drawPoints.length, map]);

  if (showPreview && previewPolygon.length >= 3) {
    const leafletPolygon = toLeafletCoordsArray(previewPolygon);
    return (
      <Polygon
        positions={leafletPolygon}
        pathOptions={{
          color: userColor,
          fillColor: userColor,
          fillOpacity: 0.4,
          weight: 3,
        }}
      />
    );
  }

  const leafletPoints = toLeafletCoordsArray(drawPoints);

  return (
    <FeatureGroup>
      {/* Route line */}
      {leafletPoints.length >= 2 && (
        <Polyline
          positions={leafletPoints}
          pathOptions={{
            color: userColor,
            weight: 3,
            opacity: 1,
          }}
        />
      )}

      {/* Ghost line */}
      {ghostPoint && leafletPoints.length > 0 && (
        <Polyline
          positions={[leafletPoints[leafletPoints.length - 1], ghostPoint]}
          pathOptions={{
            color: GHOST_COLOR,
            weight: 2,
            opacity: 0.7,
            dashArray: '2, 2',
          }}
        />
      )}

      {/* Start point marker */}
      {leafletPoints.length > 0 && (
        <CircleMarker
          center={leafletPoints[0]}
          radius={8}
          pathOptions={{
            color: '#ffffff',
            fillColor: userColor,
            fillOpacity: 1,
            weight: 2,
          }}
        />
      )}

      {/* Waypoint markers */}
      {leafletPoints.map((point, index) => (
        <CircleMarker
          key={`waypoint-${index}`}
          center={point}
          radius={5}
          pathOptions={{
            color: userColor,
            fillColor: '#ffffff',
            fillOpacity: 1,
            weight: 2,
          }}
        />
      ))}
    </FeatureGroup>
  );
}

// Main map component
export default function MapLeaflet() {
  const searchParams = useSearchParams();
  const focusTerritoryId = searchParams.get('territory');
  const mapRef = useRef<L.Map | null>(null);
  const [initialView] = useState(() =>
    getInitialMapView(DEFAULT_CENTER, DEFAULT_ZOOM, LOCATION_ZOOM)
  );
  const [currentStyle, setCurrentStyle] = useState<StyleKey>('dark');
  const [locationState, setLocationState] = useState<LocationState>(() =>
    initialView.hasSavedLocation ? 'found' : 'locating'
  );
  const [territories, setTerritories] = useState<Territory[]>([]);
  const [sponsorZones, setSponsorZones] = useState<SponsorZone[]>([]);
  const [selectedTerritory, setSelectedTerritory] = useState<Territory | null>(
    null
  );

  // Draw mode state
  const [drawMode, setDrawMode] = useState(false);
  const [drawPoints, setDrawPoints] = useState<[number, number][]>([]); // [lng, lat]
  const [ghostPoint, setGhostPoint] = useState<[number, number] | null>(null); // [lng, lat]
  const [showPreview, setShowPreview] = useState(false);
  const [previewPolygon, setPreviewPolygon] = useState<[number, number][]>([]);
  const [previewArea, setPreviewArea] = useState(0);
  const [userColor] = useState<string>(LINE_COLOR);

  // Share card state
  const [showShareCard, setShowShareCard] = useState(false);
  const [shareCardTerritory, setShareCardTerritory] = useState<Territory | null>(
    null
  );
  const [shareCardDistance, setShareCardDistance] = useState(0);
  const [shareCardDuration, setShareCardDuration] = useState(0);

  // Sponsor modal state
  const [selectedSponsorZone, setSelectedSponsorZone] =
    useState<SponsorZone | null>(null);
  const [sponsorModalOpen, setSponsorModalOpen] = useState(false);

  // Refs to avoid stale closure
  const drawPointsRef = useRef<[number, number][]>([]);
  const demoRunRef = useRef<DemoRunHandle>(null);
  const focusedTerritoryRef = useRef<string | null>(null);
  const [demoState, setDemoState] = useState<DemoRunState>({
    isPlaying: false,
    progress: 0,
    showResult: false,
    stats: { distance: 0, area: 0, time: 0 },
  });

  // Get auth context
  const { user } = useAuth();
  const { toggleFullscreen } = useFullscreen();
  const { handleGeolocate } = useMapGeolocation(mapRef, () =>
    setLocationState('found')
  );
  const userTerritories = territories.filter(
    (t) => user && territoryBelongsToUser(t, user)
  );
  const userArea = userTerritories.reduce((sum, t) => sum + t.area, 0);
  const locationLabel =
    locationState === 'found'
      ? 'Location locked'
      : locationState === 'locating'
        ? 'Finding location'
        : 'Manual location';

  // Sync draw points to ref
  useEffect(() => {
    drawPointsRef.current = drawPoints;
  }, [drawPoints]);

  // Load territories
  const loadTerritories = useCallback(async () => {
    try {
      const data = await fetchTerritories();
      setTerritories(data);
    } catch (err) {
      console.error('Failed to load territories:', err);
    }
  }, []);

  // Load sponsor zones
  const loadSponsorZones = useCallback(async () => {
    try {
      const data = await fetchSponsorZones();
      setSponsorZones(data);
    } catch (err) {
      console.error('Failed to load sponsor zones:', err);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadTerritories();
    loadSponsorZones();
  }, [loadTerritories, loadSponsorZones]);

  // Focus territory from dashboard link (?territory=id)
  useEffect(() => {
    if (!focusTerritoryId || territories.length === 0 || !mapRef.current) return;
    if (focusedTerritoryRef.current === focusTerritoryId) return;

    const territory = territories.find((t) => t.id === focusTerritoryId);
    if (!territory) return;

    focusedTerritoryRef.current = focusTerritoryId;
    setSelectedTerritory(territory);
    focusTerritoryOnMap(mapRef.current, territory);
  }, [focusTerritoryId, territories]);

  // Handle territory click
  const handleTerritoryClick = useCallback((territory: Territory) => {
    setSelectedTerritory(territory);
  }, []);

  // Handle sponsor click
  const handleSponsorClick = useCallback((zone: SponsorZone) => {
    setSelectedSponsorZone(zone);
    setSponsorModalOpen(true);
  }, []);

  // Handle map click in draw mode
  const handleMapClick = useCallback(
    (lat: number, lng: number) => {
      const newPoint: [number, number] = [lng, lat]; // [lng, lat] for geometry
      const currentPoints = drawPointsRef.current;

      // Check if clicking near start point to close loop
      if (currentPoints.length >= 3) {
        const dist = haversineDistance(newPoint, currentPoints[0]);
        if (dist < CLOSE_THRESHOLD) {
          // Close the loop
          const areaM2 = calculatePolygonArea(currentPoints);
          const areaKm2 = areaM2 / 1_000_000;
          setPreviewArea(areaKm2);
          setPreviewPolygon(currentPoints); // Keep original coords
          setShowPreview(true);
          return;
        }
      }

      setDrawPoints((prev) => [...prev, newPoint]);
    },
    []
  );

  // Enter draw mode
  const enterDrawMode = useCallback(() => {
    setDrawMode(true);
    setDrawPoints([]);
    setGhostPoint(null);
    setShowPreview(false);
    setPreviewPolygon([]);
    setPreviewArea(0);
  }, []);

  // Exit draw mode
  const exitDrawMode = useCallback((clear = true) => {
    setDrawMode(false);
    if (clear) {
      setDrawPoints([]);
      setGhostPoint(null);
      setShowPreview(false);
      setPreviewPolygon([]);
      setPreviewArea(0);
    }
  }, []);

  // Undo last point
  const undoLastPoint = useCallback(() => {
    setDrawPoints((prev) => prev.slice(0, -1));
    setShowPreview(false);
  }, []);

  // Close loop manually
  const closeLoop = useCallback(() => {
    const currentPoints = drawPointsRef.current;
    if (currentPoints.length >= 3) {
      const areaM2 = calculatePolygonArea(currentPoints);
      const areaKm2 = areaM2 / 1_000_000;
      setPreviewArea(areaKm2);
      setPreviewPolygon(currentPoints);
      setShowPreview(true);
    }
  }, []);

  // Claim territory
  const handleClaimTerritory = useCallback(async () => {
    if (!user) {
      toast.error('Please log in to claim territory');
      return;
    }

    const currentPoints = drawPointsRef.current;
    if (currentPoints.length < 3) return;

    const areaM2 = previewArea * 1_000_000;
    const geojsonPoly = coordsToGeoJSONPolygon(currentPoints);

    // Calculate center
    const lats = currentPoints.map((p) => p[1]);
    const lngs = currentPoints.map((p) => p[0]);
    const center_lat = (Math.min(...lats) + Math.max(...lats)) / 2;
    const center_lng = (Math.min(...lngs) + Math.max(...lngs)) / 2;

    try {
      const newTerritory = await claimTerritory({
        user_id: user.id,
        username: user.username,
        display_name: user.username,
        geojson: geojsonPoly,
        area: areaM2,
        center_lat,
        center_lng,
      });

      // Demo distance/duration
      const demoDistance = Math.random() * 5 + 1;
      const demoDuration = Math.random() * 30 + 15;

      setShareCardTerritory(newTerritory);
      setShareCardDistance(demoDistance);
      setShareCardDuration(demoDuration);
      setShowShareCard(true);

      loadTerritories();
      exitDrawMode(true);
    } catch (err) {
      console.error('Error claiming territory:', err);
      toast.error('Failed to claim territory');
    }
  }, [user, previewArea, loadTerritories, exitDrawMode]);

  // Convert preview polygon to Leaflet coords for display
  const leafletPreviewPolygon =
    previewPolygon.length >= 3
      ? toLeafletCoordsArray(previewPolygon)
      : [];

  const currentTile = MAP_TILES[currentStyle];

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={initialView.center}
        zoom={initialView.zoom}
        className="absolute inset-0 z-0"
        style={{ height: '100%', width: '100%' }}
        ref={mapRef}
        attributionControl={false}
      >
        <TileLayer
          url={currentTile.url}
          attribution={currentTile.attribution}
          subdomains={currentTile.subdomains || 'abc'}
        />

        {/* Map event handler */}
        <MapEventsHandler
          drawMode={drawMode}
          showPreview={showPreview}
          onMapClick={handleMapClick}
        />
        {!focusTerritoryId && (
          <AutoLocate
            onLocationStateChange={setLocationState}
            hasSavedLocation={initialView.hasSavedLocation}
          />
        )}

        {/* Territory layer */}
        <TerritoryLayer
          territories={territories}
          drawMode={drawMode}
          highlightId={focusTerritoryId ?? selectedTerritory?.id}
          onTerritoryClick={handleTerritoryClick}
        />

        {selectedTerritory && !drawMode && (
          <HighlightedTerritory territory={selectedTerritory} />
        )}

        {/* Sponsor zone layer */}
        <SponsorLayer
          sponsorZones={sponsorZones}
          drawMode={drawMode}
          onSponsorClick={handleSponsorClick}
        />

        {/* Draw layer */}
        {drawMode && (
          <DrawLayer
            drawPoints={drawPoints}
            ghostPoint={ghostPoint}
            showPreview={showPreview}
            previewPolygon={leafletPreviewPolygon}
            userColor={userColor}
          />
        )}

        {/* Territory popup */}
        {selectedTerritory && (
          <Popup
            position={toLeafletCoords([
              selectedTerritory.center_lng,
              selectedTerritory.center_lat,
            ])}
            offset={[0, -10]}
            closeButton={true}
          >
            <div className="rounded-lg border border-gray-700 bg-gray-900 p-4 min-w-48 shadow-lg">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{
                    backgroundColor: getUserColor(selectedTerritory.user_id),
                  }}
                />
                <span className="truncate font-bold text-gray-50">
                  @{selectedTerritory.username}
                </span>
              </div>
              <div className="space-y-1 text-sm text-gray-300">
                <div className="flex justify-between">
                  <span className="text-gray-500">Area:</span>
                  <span>{formatArea(selectedTerritory.area)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">
                    Captured:
                  </span>
                  <span>{formatDate(selectedTerritory.created_at)}</span>
                </div>
              </div>
            </div>
          </Popup>
        )}

        <DemoRunLayer
          ref={demoRunRef}
          onComplete={() => loadTerritories()}
          onStateChange={setDemoState}
        />
      </MapContainer>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/65 via-black/25 to-transparent px-3 pb-14 pt-3 sm:px-4">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-3">
          <div className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-lg border border-white/15 bg-gray-950/85 p-2 text-white shadow-2xl backdrop-blur-md">
            <Link
              href="/dashboard"
              className="flex size-9 items-center justify-center rounded-md bg-white/10 text-white transition-colors hover:bg-white/20"
              title="Dashboard"
            >
              <Home className="size-4" />
            </Link>
            <div className="min-w-0 pr-2">
              <div className="flex items-center gap-2">
                <MapPinned className="size-4 text-emerald-300" />
                <h1 className="truncate text-base font-bold">LoopClaim</h1>
              </div>
              <p className="truncate text-xs text-white/65">
                {user?.username ? `@${user.username}` : 'Runner'} · {locationLabel}
              </p>
            </div>
          </div>

          <div className="pointer-events-auto hidden items-center gap-2 rounded-lg border border-white/15 bg-gray-950/85 p-2 text-white shadow-2xl backdrop-blur-md sm:flex">
            <MapStat icon={Shield} label="Mine" value={userTerritories.length.toString()} />
            <MapStat icon={Route} label="Area" value={formatArea(userArea)} />
            <MapStat icon={Sparkles} label="Zones" value={sponsorZones.length.toString()} />
          </div>
        </div>
      </div>

      <div className="absolute right-3 top-24 z-10 flex flex-col gap-2 sm:right-4">
        <div className="rounded-lg border border-white/20 bg-gray-950/85 p-1 shadow-2xl backdrop-blur-md">
          <div className="mb-1 flex h-7 items-center justify-center text-white/70" title="Map layers">
            <Layers className="size-4" />
          </div>
          {STYLE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isActive = currentStyle === option.id;
            return (
              <Button
                key={option.id}
                variant={isActive ? 'default' : 'ghost'}
                size="icon"
                className={`mb-1 size-9 text-white active:scale-95 sm:size-10 ${
                  isActive
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'hover:bg-white/15'
                }`}
                onClick={() => setCurrentStyle(option.id)}
                title={option.label}
              >
                <Icon className="size-5" />
              </Button>
            );
          })}
        </div>

        <Button
          variant="outline"
          size="icon"
          className="size-9 border-white/20 bg-gray-950/85 text-white shadow-2xl backdrop-blur-md active:scale-95 hover:bg-white/15 sm:size-10"
          onClick={toggleFullscreen}
          title="Toggle fullscreen"
        >
          <Maximize2 className="size-5" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="size-9 border-white/20 bg-gray-950/85 text-white shadow-2xl backdrop-blur-md active:scale-95 hover:bg-white/15 sm:size-10"
          onClick={handleGeolocate}
          title="Go to my location"
        >
          <Locate className="size-5" />
        </Button>
      </div>

      {/* Draw Mode Controls */}
      {drawMode && (
        <div className="absolute left-2 right-16 top-24 z-10 flex flex-wrap items-center justify-start gap-2 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:justify-center sm:gap-3">
          <div className="flex items-center gap-3 rounded-lg border border-white/20 bg-gray-950/85 px-4 py-2 text-white shadow-2xl backdrop-blur-md">
            <MousePointer2 className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-medium">
              {showPreview
                ? 'Preview Mode'
                : `${drawPoints.length} point${drawPoints.length !== 1 ? 's' : ''}`}
            </span>
          </div>

          {!showPreview && drawPoints.length >= 3 && (
            <Button
              variant="default"
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={closeLoop}
            >
              <CheckCircle className="w-4 h-4 mr-1" />
              Close Loop
            </Button>
          )}

          {drawPoints.length > 0 && !showPreview && (
            <Button variant="outline" size="sm" onClick={undoLastPoint} title="Undo last point">
              <X className="w-4 h-4" />
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => exitDrawMode(true)}
            title="Cancel"
          >
            <X className="w-4 h-4 mr-1" />
            Cancel
          </Button>
        </div>
      )}

      {/* Preview Action Bar */}
      {showPreview && (
        <div className="absolute bottom-36 left-4 right-4 z-20 flex flex-col items-center gap-3 rounded-lg border border-white/20 bg-gray-950/90 px-4 py-3 text-white shadow-2xl backdrop-blur-md sm:left-1/2 sm:max-w-md sm:-translate-x-1/2 sm:flex-row sm:gap-6 sm:px-6 sm:py-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-emerald-300">
              {previewArea.toFixed(3)} km²
            </div>
            <div className="text-xs text-white/60">
              {drawPoints.length} points
            </div>
          </div>
          <div className="hidden h-10 w-px bg-white/20 sm:block" />
          <Button
            variant="default"
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={handleClaimTerritory}
          >
            Claim Territory
          </Button>
          <Button variant="outline" onClick={() => exitDrawMode(true)}>
            Cancel
          </Button>
        </div>
      )}

      <div className="absolute bottom-4 left-3 right-3 z-10 sm:left-4 sm:right-auto sm:w-[380px]">
        <div className="rounded-lg border border-white/20 bg-gray-950/90 p-3 text-white shadow-2xl backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Navigation className="size-4 text-emerald-300" />
                Territory Control
              </div>
              <p className="text-xs text-white/55">
                {drawMode
                  ? showPreview
                    ? 'Preview ready'
                    : `${drawPoints.length} point${drawPoints.length !== 1 ? 's' : ''} placed`
                  : 'Ready to claim'}
              </p>
            </div>
            <Link
              href="/leaderboard"
              className="flex size-9 items-center justify-center rounded-md bg-white/10 text-yellow-300 transition-colors hover:bg-white/20"
              title="Leaderboard"
            >
              <Trophy className="size-4" />
            </Link>
          </div>

          <div className="mb-3 grid grid-cols-3 gap-2 sm:hidden">
            <MiniStat label="Mine" value={userTerritories.length.toString()} />
            <MiniStat label="Area" value={formatArea(userArea)} />
            <MiniStat label="Zones" value={sponsorZones.length.toString()} />
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Button
              variant={drawMode ? 'default' : 'outline'}
              className={`h-11 justify-center ${
                drawMode
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/15'
              }`}
              onClick={drawMode ? () => exitDrawMode(true) : enterDrawMode}
              title={drawMode ? 'Exit draw mode' : 'Draw route'}
            >
              {drawMode ? <X className="mr-2 size-4" /> : <Pencil className="mr-2 size-4" />}
              {drawMode ? 'Exit Draw' : 'Draw Route'}
            </Button>
            <div className="flex items-center justify-center rounded-md border border-white/20 bg-white/10 px-1 [&>button]:!size-11 [&>button]:!border-0 [&>button]:!bg-transparent [&>button]:!text-white [&>button]:!shadow-none">
              <Upload className="mr-1 size-4 text-white/60" />
              <GPXUpload onTerritoryClaimed={loadTerritories} />
            </div>
          </div>
        </div>
      </div>

      {!drawMode && (
        <div className="pointer-events-auto absolute bottom-[12.5rem] right-3 z-20 sm:bottom-4 sm:right-4">
          {!demoState.isPlaying && !demoState.showResult && (
            <Button
              variant="outline"
              size="sm"
              className="border-white/20 bg-gray-950/90 text-white shadow-2xl backdrop-blur-md active:scale-95 hover:bg-white/15"
              onClick={() => demoRunRef.current?.start()}
            >
              <Play className="mr-2 size-4 text-emerald-300" />
              Watch Demo Run
            </Button>
          )}

          {demoState.isPlaying && (
            <div className="flex items-center gap-3 rounded-lg border border-white/20 bg-gray-950/90 px-4 py-3 text-white shadow-2xl backdrop-blur-md">
              <Loader2 className="size-4 animate-spin text-emerald-300" />
              <div>
                <p className="text-sm font-medium">
                  Running…{' '}
                  {Math.round(
                    (demoState.progress / (DEMO_POINT_COUNT - 1)) * 100
                  )}
                  %
                </p>
                <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-150"
                    style={{
                      width: `${(demoState.progress / (DEMO_POINT_COUNT - 1)) * 100}%`,
                    }}
                  />
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-white hover:bg-white/15"
                onClick={() => demoRunRef.current?.cancel()}
              >
                <X className="size-4" />
              </Button>
            </div>
          )}

          {demoState.showResult && (
            <div className="w-64 rounded-lg border border-white/20 bg-gray-950/95 p-4 text-white shadow-2xl backdrop-blur-md">
              <div className="mb-3 flex items-center gap-2">
                <CheckCircle className="size-5 text-emerald-300" />
                <span className="font-bold">Territory Captured!</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div>
                  <div className="font-bold text-emerald-300">
                    {demoState.stats.distance.toFixed(2)} km
                  </div>
                  <div className="text-xs text-white/55">Distance</div>
                </div>
                <div>
                  <div className="font-bold text-emerald-300">
                    {demoState.stats.area.toFixed(3)} km²
                  </div>
                  <div className="text-xs text-white/55">Area</div>
                </div>
                <div>
                  <div className="font-bold text-emerald-300">
                    {demoState.stats.time}s
                  </div>
                  <div className="text-xs text-white/55">Time</div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 w-full border-white/20 bg-white/10 text-white hover:bg-white/15"
                onClick={() => demoRunRef.current?.reset()}
              >
                Close
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Share Card Modal */}
      {showShareCard && shareCardTerritory && (
        <ShareCard
          territory={shareCardTerritory}
          routePoints={drawPointsRef.current}
          distanceKm={shareCardDistance}
          durationMin={shareCardDuration}
          open={showShareCard}
          onClose={() => {
            setShowShareCard(false);
            setShareCardTerritory(null);
          }}
        />
      )}

      {/* Sponsor Zone Modal */}
      <SponsorModal
        zone={selectedSponsorZone}
        open={sponsorModalOpen}
        onClose={() => {
          setSponsorModalOpen(false);
          setSelectedSponsorZone(null);
        }}
      />

    </div>
  );
}

function MapStat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-24 items-center gap-2 rounded-md bg-white/10 px-3 py-2">
      <Icon className="size-4 text-emerald-300" />
      <div>
        <div className="text-sm font-semibold leading-none">{value}</div>
        <div className="text-[11px] text-white/55">{label}</div>
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-white/10 px-2 py-2 text-center">
      <div className="truncate text-sm font-semibold">{value}</div>
      <div className="text-[11px] text-white/55">{label}</div>
    </div>
  );
}
