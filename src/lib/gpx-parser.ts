import { haversineDistance } from './geometry';

export interface GPXParseResult {
  points: [number, number][];
  name: string;
  distance: number;
  duration?: number;
  elevation?: number[];
}

/**
 * Parse GPX XML content and extract track points
 * @param content GPX file content as string
 * @returns Parsed GPX data including points, name, distance, and optional metadata
 */
export function parseGPX(content: string): GPXParseResult {
  // Handle empty content
  if (!content || content.trim().length === 0) {
    throw new Error('GPX content is empty');
  }

  // Parse XML
  const parser = new DOMParser();
  const doc = parser.parseFromString(content, 'application/xml');

  // Check for parse errors
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid XML format in GPX file');
  }

  // Find track points (<trkpt> elements)
  const trackPoints = doc.querySelectorAll('trkpt');

  // If no track points, try route points (<rtept>)
  let points: [number, number][] = [];
  if (trackPoints.length === 0) {
    const routePoints = doc.querySelectorAll('rtept');
    routePoints.forEach((pt) => {
      const lat = pt.getAttribute('lat');
      const lon = pt.getAttribute('lon');
      if (lat && lon) {
        const latNum = parseFloat(lat);
        const lonNum = parseFloat(lon);
        if (!isNaN(latNum) && !isNaN(lonNum)) {
          points.push([lonNum, latNum]);
        }
      }
    });
  } else {
    trackPoints.forEach((pt) => {
      const lat = pt.getAttribute('lat');
      const lon = pt.getAttribute('lon');
      if (lat && lon) {
        const latNum = parseFloat(lat);
        const lonNum = parseFloat(lon);
        if (!isNaN(latNum) && !isNaN(lonNum)) {
          points.push([lonNum, latNum]);
        }
      }
    });
  }

  // If still no points, throw error
  if (points.length === 0) {
    throw new Error('No track points found in GPX file');
  }

  // Extract route/track name
  let name = 'Unnamed Route';
  const trkName = doc.querySelector('trk > name');
  const rteName = doc.querySelector('rte > name');
  const nameEl = trkName || rteName;
  if (nameEl && nameEl.textContent) {
    name = nameEl.textContent.trim();
  }

  // Calculate total distance
  let totalDistance = 0;
  for (let i = 1; i < points.length; i++) {
    totalDistance += haversineDistance(points[i - 1], points[i]);
  }

  // Extract duration from time elements if present
  let duration: number | undefined;
  const timeElements = doc.querySelectorAll('trkpt > time, rtept > time');
  if (timeElements.length >= 2) {
    const firstTime = new Date(timeElements[0].textContent || '').getTime();
    const lastTime = new Date(timeElements[timeElements.length - 1].textContent || '').getTime();
    if (!isNaN(firstTime) && !isNaN(lastTime)) {
      duration = (lastTime - firstTime) / 1000; // seconds
    }
  }

  // Extract elevation data if present
  let elevation: number[] | undefined;
  const eleElements = doc.querySelectorAll('trkpt > ele, rtept > ele');
  if (eleElements.length > 0) {
    elevation = [];
    eleElements.forEach((el) => {
      const val = parseFloat(el.textContent || '');
      if (!isNaN(val)) {
        elevation!.push(val);
      }
    });
    if (elevation.length === 0) {
      elevation = undefined;
    }
  }

  return {
    points,
    name,
    distance: totalDistance,
    duration,
    elevation,
  };
}

/**
 * Validate if a file is a valid GPX file
 * @param file File object to validate
 * @returns true if valid GPX file
 */
export function isValidGPXFile(file: File): boolean {
  return file.name.toLowerCase().endsWith('.gpx');
}

/**
 * Read file content as text
 * @param file File object to read
 * @returns Promise resolving to file content
 */
export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      resolve(e.target?.result as string);
    };
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    reader.readAsText(file);
  });
}

// Sample GPX data for testing/demo
export const SAMPLE_GPX_DATA = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="LoopClaim">
  <trk>
    <name>Central Park Loop</name>
    <trkpt lat="40.7829" lon="-73.9654">
      <ele>15</ele>
      <time>2024-01-15T08:00:00Z</time>
    </trkpt>
    <trkpt lat="40.7850" lon="-73.9680">
      <ele>16</ele>
      <time>2024-01-15T08:05:00Z</time>
    </trkpt>
    <trkpt lat="40.7870" lon="-73.9710">
      <ele>18</ele>
      <time>2024-01-15T08:10:00Z</time>
    </trkpt>
    <trkpt lat="40.7850" lon="-73.9730">
      <ele>17</ele>
      <time>2024-01-15T08:15:00Z</time>
    </trkpt>
    <trkpt lat="40.7830" lon="-73.9700">
      <ele>15</ele>
      <time>2024-01-15T08:20:00Z</time>
    </trkpt>
    <trkpt lat="40.7829" lon="-73.9654">
      <ele>15</ele>
      <time>2024-01-15T08:25:00Z</time>
    </trkpt>
  </trk>
</gpx>`;