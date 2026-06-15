import { getUserColor } from "./user-colors";
import { createClient } from "./supabase/client";

// Territory type with GeoJSON polygon
export interface Territory {
  id: string;
  user_id: string;
  username: string;
  display_name: string;
  geojson: GeoJSON.Polygon;
  area: number; // in square meters
  center_lat: number;
  center_lng: number;
  created_at: string;
}

// Demo territories around NYC (Lower Manhattan & Brooklyn)
export const DEMO_TERRITORIES: Territory[] = [
  {
    id: "demo-1",
    user_id: "user-1",
    username: "speedrunner_42",
    display_name: "speedrunner_42",
    geojson: {
      type: "Polygon",
      coordinates: [[
        [-74.015, 40.705],
        [-74.010, 40.705],
        [-74.010, 40.710],
        [-74.015, 40.710],
        [-74.015, 40.705],
      ]],
    },
    area: 385000,
    center_lat: 40.7075,
    center_lng: -74.0125,
    created_at: "2024-01-15T10:30:00Z",
  },
  {
    id: "demo-2",
    user_id: "user-2",
    username: "marathon_maria",
    display_name: "marathon_maria",
    geojson: {
      type: "Polygon",
      coordinates: [[
        [-74.005, 40.700],
        [-73.998, 40.700],
        [-73.998, 40.708],
        [-74.005, 40.708],
        [-74.005, 40.700],
      ]],
    },
    area: 542000,
    center_lat: 40.704,
    center_lng: -74.0015,
    created_at: "2024-02-20T14:45:00Z",
  },
  {
    id: "demo-3",
    user_id: "user-3",
    username: "urban_explorer",
    display_name: "urban_explorer",
    geojson: {
      type: "Polygon",
      coordinates: [[
        [-73.990, 40.695],
        [-73.982, 40.695],
        [-73.982, 40.702],
        [-73.990, 40.702],
        [-73.990, 40.695],
      ]],
    },
    area: 478000,
    center_lat: 40.6985,
    center_lng: -73.986,
    created_at: "2024-03-10T08:15:00Z",
  },
  {
    id: "demo-4",
    user_id: "user-4",
    username: "trailblazer_nyc",
    display_name: "trailblazer_nyc",
    geojson: {
      type: "Polygon",
      coordinates: [[
        [-73.975, 40.688],
        [-73.968, 40.688],
        [-73.968, 40.695],
        [-73.975, 40.695],
        [-73.975, 40.688],
      ]],
    },
    area: 415000,
    center_lat: 40.6915,
    center_lng: -73.9715,
    created_at: "2024-04-05T16:20:00Z",
  },
  {
    id: "demo-5",
    user_id: "user-5",
    username: "city_runner",
    display_name: "city_runner",
    geojson: {
      type: "Polygon",
      coordinates: [[
        [-74.008, 40.715],
        [-74.002, 40.715],
        [-74.002, 40.722],
        [-74.008, 40.722],
        [-74.008, 40.715],
      ]],
    },
    area: 362000,
    center_lat: 40.7185,
    center_lng: -74.005,
    created_at: "2024-05-12T09:00:00Z",
  },
];

// Attempt to fetch territories from Supabase
async function fetchFromSupabase(): Promise<Territory[] | null> {
  try {
    const supabase = createClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("territories")
      .select(`
        id,
        user_id,
        area,
        center_lat,
        center_lng,
        created_at,
        geojson,
        users:user_id (
          username,
          display_name
        )
      `);

    if (error) {
      console.warn("Supabase territories fetch failed:", error.message);
      return null;
    }

    if (!data || data.length === 0) return null;

    return data.map((row: any) => ({
      id: row.id,
      user_id: row.user_id,
      username: row.users?.username ?? "Unknown",
      display_name: row.users?.username ?? row.users?.display_name ?? "Unknown",
      geojson: row.geojson,
      area: row.area,
      center_lat: row.center_lat,
      center_lng: row.center_lng,
      created_at: row.created_at,
    }));
  } catch (err) {
    console.warn("Supabase territories fetch error:", err);
    return null;
  }
}

import {
  getLocalTerritories,
} from './local-territories';

function mergeTerritories(base: Territory[], extra: Territory[]): Territory[] {
  const byId = new Map<string, Territory>();
  for (const territory of base) {
    byId.set(territory.id, {
      ...territory,
      display_name: territory.username,
    });
  }
  for (const territory of extra) {
    byId.set(territory.id, {
      ...territory,
      display_name: territory.username,
    });
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

/**
 * Fetch territories - API/Supabase, merged with any local claims
 */
export async function fetchTerritories(): Promise<Territory[]> {
  let territories: Territory[] = [];

  try {
    const response = await fetch('/api/territories');
    if (response.ok) {
      territories = await response.json();
    }
  } catch (err) {
    console.warn('API territories fetch failed:', err);
  }

  if (territories.length === 0) {
    const supabaseData = await fetchFromSupabase();
    territories = supabaseData && supabaseData.length > 0 ? supabaseData : DEMO_TERRITORIES;
  }

  return mergeTerritories(territories, getLocalTerritories());
}

/**
 * Format area in km²
 */
export function formatArea(squareMeters: number): string {
  const sqKm = squareMeters / 1_000_000;
  if (sqKm < 1) {
    return `${(sqKm * 1000).toFixed(2)} m²`;
  }
  return `${sqKm.toFixed(2)} km²`;
}

/**
 * Format date nicely
 */
export function formatDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}