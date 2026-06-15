import area from '@turf/area';
import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon';
import { polygon, point } from '@turf/helpers';

const EARTH_RADIUS_METERS = 6371000;

/**
 * Calculate distance in meters between two [lng, lat] points using haversine formula
 */
export function haversineDistance(p1: [number, number], p2: [number, number]): number {
  const lat1Rad = (p1[1] * Math.PI) / 180;
  const lat2Rad = (p2[1] * Math.PI) / 180;
  const deltaLat = ((p2[1] - p1[1]) * Math.PI) / 180;
  const deltaLng = ((p2[0] - p1[0]) * Math.PI) / 180;

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) *
    Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}

/**
 * Check if loop is closed (last point is within threshold of first point)
 */
export function isLoopClosed(points: [number, number][], thresholdMeters: number = 50): boolean {
  if (points.length < 3) return false;
  const dist = haversineDistance(points[points.length - 1], points[0]);
  return dist < thresholdMeters;
}

/**
 * Convert array of [lng, lat] coordinates to a GeoJSON Polygon
 * Ensures the polygon is closed (first point repeated at end)
 */
export function coordsToGeoJSONPolygon(coords: [number, number][]): GeoJSON.Polygon {
  // Check if already closed
  const first = coords[0];
  const last = coords[coords.length - 1];
  const isClosed = first[0] === last[0] && first[1] === last[1];

  if (isClosed) {
    return {
      type: 'Polygon',
      coordinates: [coords],
    };
  }

  // Close the polygon
  return {
    type: 'Polygon',
    coordinates: [[...coords, coords[0]]],
  };
}

/**
 * Calculate area of a polygon in square meters using Turf.js
 */
export function calculatePolygonArea(coords: [number, number][]): number {
  if (coords.length < 3) return 0;

  const geojsonPolygon = coordsToGeoJSONPolygon(coords);
  return area(polygon(geojsonPolygon.coordinates));
}

/**
 * Check if a point is inside a territory polygon
 */
export function isPointInTerritory(
  pointCoords: [number, number],
  territoryCoords: [number, number][]
): boolean {
  const pt = point(pointCoords);
  const poly = polygon(coordsToGeoJSONPolygon(territoryCoords).coordinates);
  return booleanPointInPolygon(pt, poly);
}