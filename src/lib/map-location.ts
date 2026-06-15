const STORAGE_KEY = 'loopclaim_last_location';

export interface SavedLocation {
  lat: number;
  lng: number;
  savedAt: number;
}

export function getSavedLocation(): SavedLocation | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as SavedLocation;
    if (
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lng)
    ) {
      return parsed;
    }
  } catch {
    // ignore corrupt cache
  }

  return null;
}

export function saveLastLocation(lat: number, lng: number): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ lat, lng, savedAt: Date.now() } satisfies SavedLocation)
    );
  } catch {
    // ignore quota errors
  }
}

export function getInitialMapView(
  defaultCenter: [number, number],
  defaultZoom: number,
  locationZoom: number
): { center: [number, number]; zoom: number; hasSavedLocation: boolean } {
  const saved = getSavedLocation();
  if (saved) {
    return {
      center: [saved.lat, saved.lng],
      zoom: locationZoom,
      hasSavedLocation: true,
    };
  }

  return {
    center: defaultCenter,
    zoom: defaultZoom,
    hasSavedLocation: false,
  };
}
