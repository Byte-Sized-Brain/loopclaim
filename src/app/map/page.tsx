import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import BottomNav from '@/components/bottom-nav';

const MapLeaflet = dynamic(() => import('@/components/map-leaflet'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-gray-900">
      <div className="text-center">
        <div className="mx-auto mb-4 size-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
        <p className="text-gray-400">Loading map...</p>
      </div>
    </div>
  ),
});

function MapLoading() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-gray-900">
      <div className="text-center">
        <div className="mx-auto mb-4 size-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
        <p className="text-gray-400">Loading map...</p>
      </div>
    </div>
  );
}

export default function MapPage() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <main className="relative min-h-0 flex-1">
        <Suspense fallback={<MapLoading />}>
          <MapLeaflet />
        </Suspense>
      </main>
      <BottomNav />
    </div>
  );
}
