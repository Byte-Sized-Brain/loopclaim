'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { Trophy, Medal, Award, ArrowLeft, Map, Users, Crown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { fetchTerritories, formatArea, Territory } from '@/lib/territories';
import { getUserColor } from '@/lib/user-colors';
import { useAuth } from '@/lib/auth-context';
import { haversineDistance } from '@/lib/geometry';

interface LeaderboardEntry {
  id: string;
  username: string;
  display_name: string;
  total_area: number;
  runs_count: number;
  center_lat: number;
  center_lng: number;
  created_at: string;
}

type FilterType = 'all' | 'week' | 'nearby';

function computeRankingsFromTerritories(territories: Territory[]): LeaderboardEntry[] {
  const userMap: Map<string, LeaderboardEntry> = new globalThis.Map<string, LeaderboardEntry>();

  territories.forEach((t) => {
    const existing = userMap.get(t.user_id);
    if (existing) {
      existing.total_area += t.area;
      existing.runs_count += 1;
      // Update center to average
      existing.center_lat = (existing.center_lat + t.center_lat) / 2;
      existing.center_lng = (existing.center_lng + t.center_lng) / 2;
    } else {
      userMap.set(t.user_id, {
        id: t.user_id,
        username: t.username,
        display_name: t.username,
        total_area: t.area,
        runs_count: 1,
        center_lat: t.center_lat,
        center_lng: t.center_lng,
        created_at: t.created_at,
      });
    }
  });

  return Array.from(userMap.values()).sort((a, b) => b.total_area - a.total_area);
}

async function fetchRankingsFromTerritories(): Promise<LeaderboardEntry[]> {
  const territories = await fetchTerritories();
  return computeRankingsFromTerritories(territories);
}

function PodiumPlace({
  entry,
  rank,
  height,
  isCurrentUser,
}: {
  entry: LeaderboardEntry;
  rank: number;
  height: string;
  isCurrentUser: boolean;
}) {
  const color = getUserColor(entry.id);
  const medalColor =
    rank === 1 ? 'text-yellow-500' : rank === 2 ? 'text-gray-400' : 'text-amber-600';
  const bgColor =
    rank === 1
      ? 'bg-gradient-to-t from-yellow-600 to-yellow-400'
      : rank === 2
        ? 'bg-gradient-to-t from-gray-500 to-gray-300'
        : 'bg-gradient-to-t from-amber-600 to-amber-400';
  const crown = rank === 1;

  return (
    <div className="flex flex-col items-center flex-1 w-full sm:max-w-[120px]">
      {/* Avatar and name */}
      <div className="flex flex-col items-center mb-2">
        {crown && <Crown className="w-6 h-6 text-yellow-400 mb-1 animate-pulse" />}
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg border-2 border-white shadow-lg"
          style={{ backgroundColor: color }}
        >
          {entry.username.charAt(0).toUpperCase()}
        </div>
        <span className="mt-1 text-sm font-semibold text-center max-w-[80px] truncate">
          @{entry.username}
        </span>
        {isCurrentUser && (
          <span className="text-xs text-emerald-600 font-medium">(You)</span>
        )}
      </div>

      {/* Podium block */}
      <div
        className={`w-full ${bgColor} rounded-t-lg flex items-end justify-center pb-3 pt-6 text-white shadow-xl ${isCurrentUser ? 'ring-2 ring-emerald-400 ring-offset-2' : ''}`}
        style={{ height }}
      >
        <div className="text-center">
          <div className={`${medalColor} flex justify-center mb-1`}>
            {rank === 1 ? (
              <Trophy className="w-6 h-6" />
            ) : rank === 2 ? (
              <Medal className="w-6 h-6" />
            ) : (
              <Award className="w-6 h-6" />
            )}
          </div>
          <div className="text-xs opacity-80">{formatArea(entry.total_area)}</div>
          <div className="text-xs font-bold">#{rank}</div>
        </div>
      </div>
    </div>
  );
}

function RankingRow({
  entry,
  rank,
  isCurrentUser,
}: {
  entry: LeaderboardEntry;
  rank: number;
  isCurrentUser: boolean;
}) {
  const color = getUserColor(entry.id);

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
        isCurrentUser
          ? 'border border-emerald-800/60 bg-emerald-950/30'
          : 'hover:bg-muted/50'
      }`}
    >
      {/* Rank */}
      <div className="w-8 text-center">
        <span
          className={`text-lg font-bold ${
            rank <= 3 ? 'text-yellow-600 dark:text-yellow-400' : 'text-muted-foreground'
          }`}
        >
          {rank}
        </span>
      </div>

      {/* Avatar */}
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0 border-2 border-white dark:border-gray-800 shadow"
        style={{ backgroundColor: color }}
      >
        {entry.username.charAt(0).toUpperCase()}
      </div>

      {/* Name */}
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate flex items-center gap-2">
          @{entry.username}
          {isCurrentUser && (
            <span className="text-xs bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded">
              You
            </span>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="text-right flex-shrink-0">
        <div className="font-semibold">{formatArea(entry.total_area)}</div>
        <div className="text-xs text-muted-foreground">
          {entry.runs_count} run{entry.runs_count !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 p-3">
      <Skeleton className="w-8 h-6" />
      <Skeleton className="w-10 h-10 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-20" />
      </div>
      <div className="space-y-2 text-right">
        <Skeleton className="h-4 w-16 ml-auto" />
        <Skeleton className="h-3 w-12 ml-auto" />
      </div>
    </div>
  );
}

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [rankings, setRankings] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  // Fetch rankings
  useEffect(() => {
    async function loadRankings() {
      setLoading(true);
      try {
        const computed = await fetchRankingsFromTerritories();
        setRankings(computed);
      } finally {
        setLoading(false);
      }
    }
    loadRankings();
  }, []);

  // Get user location for "nearby" filter
  useEffect(() => {
    if (filter === 'nearby') {
      navigator.geolocation?.getCurrentPosition(
        (pos) => {
          setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {
          setUserLocation(null);
        }
      );
    }
  }, [filter]);

  // Filter rankings based on selected tab
  const filteredRankings = useMemo(() => {
    if (loading) return [];

    switch (filter) {
      case 'week': {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        // For demo, just return all (since demo data is old)
        return rankings;
      }
      case 'nearby': {
        if (!userLocation) return rankings;
        return [...rankings]
          .map((r) => ({
            ...r,
            // haversineDistance expects [lng, lat] format
            distance: haversineDistance(
              [userLocation.lng, userLocation.lat],
              [r.center_lng, r.center_lat]
            ),
          }))
          .sort((a, b) => a.distance - b.distance);
      }
      default:
        return rankings;
    }
  }, [rankings, filter, userLocation, loading]);

  const topThree = filteredRankings.slice(0, 3);
  const restRankings = filteredRankings.slice(3);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-gray-800 bg-gray-950/90 backdrop-blur-md">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm">Back</span>
          </Link>
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-yellow-500" />
            <h1 className="text-xl font-bold">Leaderboard</h1>
          </div>
          <Link
            href="/map"
            className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 transition-colors"
          >
            <Map className="w-5 h-5" />
            <span className="text-sm">Map</span>
          </Link>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Podium */}
        <section>
          <div className="flex flex-col sm:flex-row items-center sm:items-end justify-center gap-2 sm:gap-2 px-4">
            {/* #2 (left) */}
            {topThree[1] ? (
              <PodiumPlace
                entry={topThree[1]}
                rank={2}
                height="h-28"
                isCurrentUser={user?.id === topThree[1].id}
              />
            ) : (
              <div className="flex-1 h-28 flex items-end justify-center">
                <div className="w-full bg-gray-200 dark:bg-gray-700 h-20 rounded-t-lg opacity-50 flex items-end justify-center pb-3">
                  <Medal className="w-6 h-6 text-gray-400" />
                </div>
              </div>
            )}

            {/* #1 (center, taller) */}
            {topThree[0] ? (
              <PodiumPlace
                entry={topThree[0]}
                rank={1}
                height="h-36"
                isCurrentUser={user?.id === topThree[0].id}
              />
            ) : (
              <div className="flex-1 h-36 flex items-end justify-center">
                <div className="w-full bg-gray-200 dark:bg-gray-700 h-28 rounded-t-lg opacity-50 flex items-end justify-center pb-3">
                  <Trophy className="w-6 h-6 text-gray-400" />
                </div>
              </div>
            )}

            {/* #3 (right) */}
            {topThree[2] ? (
              <PodiumPlace
                entry={topThree[2]}
                rank={3}
                height="h-20"
                isCurrentUser={user?.id === topThree[2].id}
              />
            ) : (
              <div className="flex-1 h-20 flex items-end justify-center">
                <div className="w-full bg-gray-200 dark:bg-gray-700 h-14 rounded-t-lg opacity-50 flex items-end justify-center pb-3">
                  <Award className="w-6 h-6 text-gray-400" />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Filters */}
        <section>
          <Tabs
            value={filter}
            onValueChange={(v) => setFilter(v as FilterType)}
            className="w-full"
          >
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="all" className="flex-1">
                All Time
              </TabsTrigger>
              <TabsTrigger value="week" className="flex-1">
                This Week
              </TabsTrigger>
              <TabsTrigger value="nearby" className="flex-1">
                Nearby
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </section>

        {/* Rankings List */}
        <section>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Users className="w-5 h-5" />
                Runners
                <span className="text-sm font-normal text-muted-foreground ml-auto">
                  {loading ? '...' : filteredRankings.length}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {loading ? (
                <>
                  <SkeletonRow />
                  <SkeletonRow />
                  <SkeletonRow />
                  <SkeletonRow />
                  <SkeletonRow />
                </>
              ) : filteredRankings.length === 0 ? (
                <div className="py-12 text-center">
                  <Users className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-muted-foreground">No runners yet.</p>
                  <p className="text-sm text-muted-foreground">
                    Be the first to claim territory!
                  </p>
                  <Link href="/map">
                    <Button variant="outline" className="mt-4">
                      Go to Map
                    </Button>
                  </Link>
                </div>
              ) : (
                <>
                  {restRankings.map((entry, idx) => (
                    <RankingRow
                      key={entry.id}
                      entry={entry}
                      rank={idx + 4}
                      isCurrentUser={user?.id === entry.id}
                    />
                  ))}
                </>
              )}
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
