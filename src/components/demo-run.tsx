'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Polyline, Polygon, useMap } from 'react-leaflet';
import { DEMO_ROUTE } from '@/lib/demo-route';
import { calculatePolygonArea, haversineDistance } from '@/lib/geometry';

const DEMO_ROUTE_LEAFLET = DEMO_ROUTE.map(
  ([lng, lat]) => [lat, lng] as [number, number]
);

export const DEMO_POINT_COUNT = DEMO_ROUTE_LEAFLET.length;

export interface DemoRunState {
  isPlaying: boolean;
  progress: number;
  showResult: boolean;
  stats: { distance: number; area: number; time: number };
}

export interface DemoRunHandle {
  start: () => void;
  cancel: () => void;
  reset: () => void;
}

interface DemoRunLayerProps {
  onComplete?: (territoryData: {
    points: [number, number][];
    area: number;
    distance: number;
  }) => void;
  onStateChange?: (state: DemoRunState) => void;
}

const INITIAL_STATS = { distance: 0, area: 0, time: 0 };

export const DemoRunLayer = forwardRef<DemoRunHandle, DemoRunLayerProps>(
  function DemoRunLayer({ onComplete, onStateChange }, ref) {
    const map = useMap();
    const [showResult, setShowResult] = useState(false);
    const [stats, setStats] = useState(INITIAL_STATS);
    const [trail, setTrail] = useState<[number, number][]>([]);
    const [fillOpacity, setFillOpacity] = useState(0);

    const isPlayingRef = useRef(false);
    const progressRef = useRef(0);
    const animationRef = useRef<number | null>(null);
    const lastTimeRef = useRef<number>(0);

    const notify = useCallback(
      (state: DemoRunState) => {
        onStateChange?.(state);
      },
      [onStateChange]
    );

    const calculateTotalDistance = useCallback((points: [number, number][]) => {
      let total = 0;
      const lngLatPoints = points.map(([lat, lng]) => [lng, lat] as [number, number]);
      for (let i = 1; i < lngLatPoints.length; i++) {
        total += haversineDistance(lngLatPoints[i - 1], lngLatPoints[i]);
      }
      total += haversineDistance(
        lngLatPoints[lngLatPoints.length - 1],
        lngLatPoints[0]
      );
      return total;
    }, []);

    const stopAnimation = useCallback(() => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    }, []);

    const reset = useCallback(() => {
      stopAnimation();
      isPlayingRef.current = false;
      progressRef.current = 0;
      setShowResult(false);
      setFillOpacity(0);
      setTrail([]);
      setStats(INITIAL_STATS);
      notify({
        isPlaying: false,
        progress: 0,
        showResult: false,
        stats: INITIAL_STATS,
      });
    }, [notify, stopAnimation]);

    const finishDemo = useCallback(() => {
      isPlayingRef.current = false;
      stopAnimation();

      const areaM2 = calculatePolygonArea(DEMO_ROUTE);
      const distance = calculateTotalDistance(DEMO_ROUTE_LEAFLET);
      const nextStats = {
        distance: distance / 1000,
        area: areaM2 / 1_000_000,
        time: Math.round((DEMO_ROUTE.length * 150) / 1000),
      };

      progressRef.current = DEMO_ROUTE_LEAFLET.length - 1;
      setStats(nextStats);
      setTrail(DEMO_ROUTE_LEAFLET);
      setFillOpacity(0.4);
      setShowResult(true);
      notify({
        isPlaying: false,
        progress: progressRef.current,
        showResult: true,
        stats: nextStats,
      });

      onComplete?.({
        points: DEMO_ROUTE,
        area: nextStats.area,
        distance: nextStats.distance,
      });
    }, [calculateTotalDistance, notify, onComplete, stopAnimation]);

    const animate = useCallback(
      (timestamp: number) => {
        if (!isPlayingRef.current) return;

        const elapsed = timestamp - lastTimeRef.current;
        const speed = 150;

        if (elapsed >= speed) {
          lastTimeRef.current = timestamp;
          const next = progressRef.current + 1;

          if (next >= DEMO_ROUTE_LEAFLET.length - 1) {
            progressRef.current = next;
            finishDemo();
            return;
          }

          progressRef.current = next;
          const completedUpTo = DEMO_ROUTE_LEAFLET.slice(0, next + 1);
          setTrail(completedUpTo);
          map.panTo(DEMO_ROUTE_LEAFLET[next], { animate: true, duration: 0.1 });
          notify({
            isPlaying: true,
            progress: next,
            showResult: false,
            stats: INITIAL_STATS,
          });
        }

        animationRef.current = requestAnimationFrame(animate);
      },
      [finishDemo, map, notify]
    );

    const start = useCallback(() => {
      reset();
      isPlayingRef.current = true;
      progressRef.current = 0;
      setTrail([DEMO_ROUTE_LEAFLET[0]]);
      notify({
        isPlaying: true,
        progress: 0,
        showResult: false,
        stats: INITIAL_STATS,
      });

      map.flyTo(DEMO_ROUTE_LEAFLET[0], 14, { duration: 1 });

      window.setTimeout(() => {
        if (!isPlayingRef.current) return;
        lastTimeRef.current = performance.now();
        animationRef.current = requestAnimationFrame(animate);
      }, 1200);
    }, [animate, map, notify, reset]);

    const cancel = useCallback(() => {
      stopAnimation();
      isPlayingRef.current = false;
      progressRef.current = 0;
      setTrail([]);
      notify({
        isPlaying: false,
        progress: 0,
        showResult: false,
        stats,
      });
    }, [notify, stats, stopAnimation]);

    useImperativeHandle(ref, () => ({ start, cancel, reset }), [start, cancel, reset]);

    useEffect(() => () => stopAnimation(), [stopAnimation]);

    return (
      <>
        {trail.length >= 2 && (
          <Polyline
            positions={trail}
            pathOptions={{
              color: '#22c55e',
              weight: 4,
              opacity: 0.95,
            }}
          />
        )}
        {showResult && (
          <Polygon
            positions={DEMO_ROUTE_LEAFLET}
            pathOptions={{
              color: '#22c55e',
              fillColor: '#22c55e',
              fillOpacity,
              weight: 3,
            }}
          />
        )}
      </>
    );
  }
);
