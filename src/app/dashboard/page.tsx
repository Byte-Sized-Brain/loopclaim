'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Compass,
  LogOut,
  Map,
  MapPin,
  Route,
  Trophy,
  User,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import BottomNav from '@/components/bottom-nav';
import { useAuth } from '@/lib/auth-context';
import { fetchTerritories, formatArea, formatDate, Territory } from '@/lib/territories';
import { getUserColor } from '@/lib/user-colors';
import { territoryBelongsToUser } from '@/lib/local-territories';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [territories, setTerritories] = useState<Territory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      try {
        const data = await fetchTerritories();
        if (!cancelled) {
          setTerritories(data);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const userTerritories = useMemo(
    () =>
      user
        ? territories.filter((territory) => territoryBelongsToUser(territory, user))
        : [],
    [territories, user]
  );

  const totalArea = useMemo(
    () => userTerritories.reduce((sum, territory) => sum + territory.area, 0),
    [userTerritories]
  );

  const latestTerritory = useMemo(
    () =>
      [...userTerritories].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )[0],
    [userTerritories]
  );
  const userColor = user ? getUserColor(user.id) : '#10b981';

  return (
    <div className="min-h-screen bg-gray-950 text-gray-50">
      <header className="sticky top-0 z-20 border-b border-gray-800 bg-gray-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Route className="size-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">LoopClaim</h1>
              <p className="text-xs text-muted-foreground">Dashboard</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={logout} title="Log out">
            <LogOut className="size-4" />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 pb-24">
        <section className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
          <Card>
            <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <Avatar className="size-16 border-4 border-gray-800 shadow">
                  <AvatarFallback
                    className="text-xl font-bold text-white"
                    style={{ backgroundColor: userColor }}
                  >
                    {user?.username.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="text-2xl font-bold">@{user?.username}</h2>
                  <p className="text-sm text-muted-foreground">Welcome back</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link href="/map">
                  <Button className="bg-emerald-600 hover:bg-emerald-700">
                    <Map className="mr-2 size-4" />
                    Open Map
                  </Button>
                </Link>
                <Link href="/profile">
                  <Button variant="outline">
                    <User className="mr-2 size-4" />
                    Profile
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Compass className="size-4 text-emerald-600" />
                Next Step
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Open the map when you are ready to draw, upload, or claim a route.
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="mt-4 grid gap-4 sm:grid-cols-3">
          <MetricCard
            icon={Map}
            label="Your Territory"
            loading={loading}
            value={formatArea(totalArea)}
          />
          <MetricCard
            icon={Route}
            label="Claims"
            loading={loading}
            value={userTerritories.length.toString()}
          />
          <MetricCard
            icon={Trophy}
            label="Leaderboard"
            loading={loading}
            value={territories.length ? 'Active' : 'New'}
          />
        </section>

        <section className="mt-4 grid gap-4 md:grid-cols-[0.8fr_1.2fr]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="size-4 text-emerald-600" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-12 rounded-lg" />
                  <Skeleton className="h-12 rounded-lg" />
                </div>
              ) : latestTerritory ? (
                <div className="rounded-lg border border-gray-800 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">Territory claimed</p>
                      <p className="text-sm text-muted-foreground">
                        {formatArea(latestTerritory.area)} on{' '}
                        {formatDate(latestTerritory.created_at)}
                      </p>
                    </div>
                    <Link href={`/map?territory=${latestTerritory.id}`}>
                      <Button variant="outline" size="sm" className="shrink-0">
                        <MapPin className="mr-1.5 size-4" />
                        View on map
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No claims yet. Your first closed loop will show up here.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-3">
              <Link href="/map">
                <Button variant="outline" className="w-full justify-start">
                  <Map className="mr-2 size-4" />
                  Map
                </Button>
              </Link>
              <Link href="/leaderboard">
                <Button variant="outline" className="w-full justify-start">
                  <Trophy className="mr-2 size-4" />
                  Leaderboard
                </Button>
              </Link>
              <Link href="/profile">
                <Button variant="outline" className="w-full justify-start">
                  <User className="mr-2 size-4" />
                  Profile
                </Button>
              </Link>
            </CardContent>
          </Card>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  loading,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  loading: boolean;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-emerald-950 text-emerald-300">
          <Icon className="size-5" />
        </div>
        {loading ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">{value}</div>}
        <div className="text-sm text-muted-foreground">{label}</div>
      </CardContent>
    </Card>
  );
}
