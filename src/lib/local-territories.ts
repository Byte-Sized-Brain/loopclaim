'use client';

import { Territory } from './territories';

const LOCAL_STORAGE_KEY = 'loopclaim_territories';

function normalizeTerritory(territory: Territory): Territory {
  let geojson = territory.geojson;
  if (typeof geojson === 'string') {
    try {
      geojson = JSON.parse(geojson) as GeoJSON.Polygon;
    } catch {
      geojson = territory.geojson;
    }
  }
  return {
    ...territory,
    geojson,
    display_name: territory.username,
  };
}

export function getLocalTerritories(): Territory[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored) {
      return (JSON.parse(stored) as Territory[]).map(normalizeTerritory);
    }
  } catch (err) {
    console.warn('Error reading local territories:', err);
  }
  return [];
}

export function setLocalTerritories(territories: Territory[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(territories));
  } catch (err) {
    console.warn('Error saving local territories:', err);
  }
}

/** Re-link saved claims to the current user id after login. */
export function migrateTerritoriesForUser(username: string, userId: string): void {
  const normalized = username.trim().toLowerCase();
  const territories = getLocalTerritories();
  let changed = false;

  const updated = territories.map((territory) => {
    if (territory.username.toLowerCase() === normalized && territory.user_id !== userId) {
      changed = true;
      return { ...territory, user_id: userId };
    }
    return territory;
  });

  if (changed) {
    setLocalTerritories(updated);
  }
}

export function territoryBelongsToUser(
  territory: Territory,
  user: { id: string; username: string }
): boolean {
  return (
    territory.user_id === user.id ||
    territory.username.toLowerCase() === user.username.toLowerCase()
  );
}
