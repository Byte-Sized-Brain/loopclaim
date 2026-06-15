'use client';

import { Territory } from './territories';
import { fetchTerritories as fetchAllTerritories } from './territories';
import {
  getLocalTerritories,
  setLocalTerritories,
} from './local-territories';

interface ClaimTerritoryData {
  user_id: string;
  username: string;
  display_name: string;
  geojson: GeoJSON.Polygon;
  area: number;
  center_lat: number;
  center_lng: number;
  name?: string;
}

/**
 * Fetch all territories (delegates to shared fetchTerritories)
 */
export async function fetchTerritories(): Promise<Territory[]> {
  return fetchAllTerritories();
}

/**
 * Claim a new territory by posting to the API
 * Falls back to localStorage if Supabase is not configured
 */
export async function claimTerritory(data: ClaimTerritoryData): Promise<Territory> {
  // First try the API
  try {
    const response = await fetch('/api/territories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (response.ok) {
      const territory = await response.json();
      // Store in localStorage as backup
      const localTerritories = getLocalTerritories();
      localTerritories.push(territory);
      setLocalTerritories(localTerritories);
      return territory;
    } else if (response.status === 401 || response.status === 400) {
      throw new Error('Unauthorized');
    } else {
      throw new Error(`HTTP error: ${response.status}`);
    }
  } catch (err) {
    // If API fails (e.g., Supabase not configured), store locally
    if (err instanceof Error && err.message.includes('HTTP error: 5')) {
      console.warn('API server error, storing territory locally');
    }

    // Create a local-only territory
    const localTerritory: Territory = {
      id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      user_id: data.user_id,
      username: data.username,
      display_name: data.display_name,
      geojson: data.geojson,
      area: data.area,
      center_lat: data.center_lat,
      center_lng: data.center_lng,
      created_at: new Date().toISOString(),
    };

    const localTerritories = getLocalTerritories();
    localTerritories.push(localTerritory);
    setLocalTerritories(localTerritories);

    return localTerritory;
  }
}