'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Map,
  Trophy,
  Ruler,
  Footprints,
  Flame,
  Lock,
  ChevronRight,
  LogOut,
  Calendar,
  Award,
  Target,
  Crown,
  Globe,
  Zap,
  Clock,
  User,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/lib/auth-context';
import { getUserColor } from '@/lib/user-colors';
import { fetchTerritories, formatArea, formatDate } from '@/lib/territories';
import { territoryBelongsToUser } from '@/lib/local-territories';
import { BADGES, getBadgesWithStatus, getEarnedBadges, UserStats } from '@/lib/badges';
import { generateActivityFeed, timeAgo } from '@/lib/activity';
import { createClient } from '@/lib/supabase/client';

interface ProfileStats {
  total_territory: number;
  total_distance: number;
  runs_count: number;
  current_streak: number;
  longest_streak: number;
  rank?: number;
  joined_at: string;
}

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<ProfileStats>({
    total_territory: 0,
    total_distance: 0,
    runs_count: 0,
    current_streak: 0,
    longest_streak: 0,
    joined_at: new Date().toISOString(),
  });
  const [territories, setTerritories] = useState<ReturnType<typeof fetchTerritories> extends Promise<infer T> ? T : never[]>([]);

  // Fetch user stats and territories
  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      try {
        const supabase = createClient();
        let userStats: ProfileStats;

        if (supabase && user) {
          // Fetch from Supabase
          const { data: userData } = await supabase
            .from('users')
            .select('total_territory, total_distance, runs_count, current_streak, longest_streak, created_at')
            .eq('id', user.id)
            .single();

          if (userData) {
            userStats = {
              total_territory: userData.total_territory ?? 0,
              total_distance: userData.total_distance ?? 0,
              runs_count: userData.runs_count ?? 0,
              current_streak: userData.current_streak ?? 0,
              longest_streak: userData.longest_streak ?? 0,
              joined_at: userData.created_at ?? new Date().toISOString(),
            };
          } else {
            userStats = getDefaultStats();
          }
        } else {
          userStats = getDefaultStats();
        }

        // Fetch territories
        const territoriesData = await fetchTerritories();
        setTerritories(territoriesData);

        // Calculate rank
        const userTerritories = territoriesData.filter(
          (t) => user && territoryBelongsToUser(t, user)
        );
        const allUsers = new globalThis.Map<string, number>();
        territoriesData.forEach((t: any) => {
          const key = t.username.toLowerCase();
          allUsers.set(key, (allUsers.get(key) ?? 0) + t.area);
        });
        const sortedUsers = Array.from(allUsers.entries()).sort((a, b) => b[1] - a[1]);
        const rankIndex = sortedUsers.findIndex(
          ([username]) => username === user?.username.toLowerCase()
        );
        if (rankIndex !== -1) {
          userStats.rank = rankIndex + 1;
        }

        if (userTerritories.length > 0) {
          userStats.total_territory = userTerritories.reduce((sum, t) => sum + t.area, 0);
          userStats.runs_count = userTerritories.length;
        }

        setStats({ ...userStats });
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [user]);

  function getDefaultStats(): ProfileStats {
    return {
      total_territory: 0,
      total_distance: 0,
      runs_count: 0,
      current_streak: 3,
      longest_streak: 7,
      joined_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  // Calculate user stats for badges
  const userStats: UserStats = useMemo(() => ({
    total_territory: stats.total_territory,
    total_distance: stats.total_distance,
    runs_count: stats.runs_count,
    current_streak: stats.current_streak,
    longest_streak: stats.longest_streak,
    territory_count: user
      ? (territories as any[]).filter((t) => territoryBelongsToUser(t, user)).length
      : 0,
    map_style_count: 1,
    rank: stats.rank,
    avg_pace: 5.5,
  }), [stats, territories, user]);

  const badges = useMemo(() => getBadgesWithStatus(userStats), [userStats]);
  const activities = useMemo(() => {
    const earnedBadges = getEarnedBadges(userStats);
    return user
      ? generateActivityFeed(territories as any[], user, earnedBadges)
      : [];
  }, [territories, user, userStats]);

  const userColor = user ? getUserColor(user.id) : '#888888';

  // Generate last 7 days streak data
  const streakDays = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      // For demo, make first 5 days active, last 2 vary
      days.push({
        date: date.toLocaleDateString('en-US', { weekday: 'short' }),
        active: i >= 2 || (i === 1 && stats.current_streak > 0),
      });
    }
    return days;
  }, [stats.current_streak]);

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950">
        <Card className="w-full max-w-sm mx-4">
          <CardContent className="pt-6 text-center">
            <User className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">Please log in to view your profile</p>
            <Link href="/login">
              <Button>Log In</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-gray-800 bg-gray-950/90 backdrop-blur-md">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <Link
            href="/map"
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronRight className="w-5 h-5 rotate-180" />
            <span className="text-sm">Map</span>
          </Link>
          <div className="flex items-center gap-2">
            <User className="w-6 h-6 text-emerald-600" />
            <h1 className="text-xl font-bold">Profile</h1>
          </div>
          <Button variant="ghost" size="sm" onClick={logout} className="text-muted-foreground">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Profile Header */}
        <section className="text-center">
          <div
            className="w-24 h-24 rounded-full mx-auto flex items-center justify-center text-white text-3xl font-bold border-4 border-white shadow-xl"
            style={{ backgroundColor: userColor }}
          >
            {user.username.charAt(0).toUpperCase()}
          </div>
          <h2 className="mt-4 text-2xl font-bold">@{user.username}</h2>
          <div className="mt-2 flex items-center justify-center gap-2">
            {loading ? (
              <Skeleton className="h-5 w-24" />
            ) : stats.rank ? (
              <>
                <Crown className="w-4 h-4 text-yellow-500" />
                <span className="text-sm font-medium text-yellow-600 dark:text-yellow-400">
                  #{stats.rank} on Leaderboard
                </span>
              </>
            ) : (
              <span className="text-sm text-muted-foreground">Unranked</span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Joined {formatDate(stats.joined_at)}
          </p>
        </section>

        {/* Stats Cards */}
        <section className="grid grid-cols-2 gap-3">
          {loading ? (
            <>
              <Skeleton className="h-28 rounded-xl" />
              <Skeleton className="h-28 rounded-xl" />
              <Skeleton className="h-28 rounded-xl" />
              <Skeleton className="h-28 rounded-xl" />
            </>
          ) : (
            <>
              <StatCard
                icon={Map}
                label="Total Territory"
                value={formatArea(stats.total_territory)}
                color="text-emerald-600"
                bgColor="bg-emerald-100 dark:bg-emerald-900/30"
              />
              <StatCard
                icon={Ruler}
                label="Total Distance"
                value={`${stats.total_distance.toFixed(1)} km`}
                color="text-blue-600"
                bgColor="bg-blue-100 dark:bg-blue-900/30"
              />
              <StatCard
                icon={Footprints}
                label="Runs Count"
                value={stats.runs_count.toString()}
                color="text-purple-600"
                bgColor="bg-purple-100 dark:bg-purple-900/30"
              />
              <StatCard
                icon={Flame}
                label="Current Streak"
                value={`${stats.current_streak} days`}
                color="text-orange-600"
                bgColor="bg-orange-100 dark:bg-orange-900/30"
              />
            </>
          )}
        </section>

        {/* Streak Display */}
        <section>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Flame className="w-5 h-5 text-orange-500" />
                Streak
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                    <Flame className="w-8 h-8 text-orange-500" />
                  </div>
                  <div>
                    <div className="text-3xl font-bold">{stats.current_streak}</div>
                    <div className="text-sm text-muted-foreground">
                      Longest: {stats.longest_streak} days
                    </div>
                  </div>
                </div>
              </div>

              {/* Weekly calendar strip */}
              <div className="mt-4 flex justify-between gap-1">
                {streakDays.map((day, i) => (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <span className="text-xs text-muted-foreground">{day.date}</span>
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        day.active
                          ? 'bg-orange-500 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 text-muted-foreground'
                      }`}
                    >
                      {day.active ? (
                        <Flame className="w-4 h-4" />
                      ) : (
                        <div className="w-2 h-2 rounded-full bg-gray-400" />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {stats.current_streak === 0 && (
                <p className="mt-4 text-sm text-muted-foreground text-center">
                  Start running to build your streak!
                </p>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Achievement Badges */}
        <section>
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" />
            Achievements
            <span className="text-sm font-normal text-muted-foreground">
              ({badges.filter((b) => b.earned).length}/{badges.length})
            </span>
          </h3>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
            {badges.map((badge) => {
              const Icon = badge.icon;
              return (
                <div
                  key={badge.key}
                  className={`flex-shrink-0 w-28 p-3 rounded-xl border transition-all ${
                    badge.earned
                      ? 'border-border bg-gray-900 shadow-sm'
                      : 'border-gray-800 bg-gray-900/50 opacity-60'
                  }`}
                >
                  <div className="flex flex-col items-center text-center gap-2">
                    <div
                      className={`w-12 h-12 rounded-full ${badge.bgColor} flex items-center justify-center relative`}
                    >
                      <Icon className={`w-6 h-6 ${badge.color}`} />
                      {!badge.earned && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-full">
                          <Lock className="w-4 h-4 text-gray-600" />
                        </div>
                      )}
                    </div>
                    <div className="text-sm font-medium leading-tight">{badge.name}</div>
                    <div className="text-xs text-muted-foreground leading-tight">
                      {badge.description}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Activity Feed */}
        <section>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Clock className="w-5 h-5" />
                Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-12 rounded-lg" />
                  <Skeleton className="h-12 rounded-lg" />
                  <Skeleton className="h-12 rounded-lg" />
                </div>
              ) : activities.length === 0 ? (
                <div className="py-8 text-center">
                  <Clock className="w-10 h-10 mx-auto text-muted-foreground/50 mb-2" />
                  <p className="text-muted-foreground">No activity yet.</p>
                  <p className="text-sm text-muted-foreground">
                    Go claim some territory!
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          activity.type === 'badge'
                            ? 'bg-amber-100 dark:bg-amber-900/30'
                            : 'bg-emerald-100 dark:bg-emerald-900/30'
                        }`}
                      >
                        {activity.type === 'badge' ? (
                          <Trophy className="w-4 h-4 text-amber-600" />
                        ) : (
                          <Map className="w-4 h-4 text-emerald-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{activity.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {timeAgo(activity.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-gray-800 bg-gray-950">
        <div className="max-w-lg mx-auto flex justify-around py-2">
          <Link
            href="/map"
            className="flex flex-col items-center gap-1 p-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <Map className="w-5 h-5" />
            <span className="text-xs">Map</span>
          </Link>
          <Link
            href="/leaderboard"
            className="flex flex-col items-center gap-1 p-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <Trophy className="w-5 h-5" />
            <span className="text-xs">Leaderboard</span>
          </Link>
          <Link
            href="/profile"
            className="flex flex-col items-center gap-1 p-2 text-emerald-600 font-medium"
          >
            <User className="w-5 h-5" />
            <span className="text-xs">Profile</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
  bgColor,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  color: string;
  bgColor: string;
}) {
  return (
    <Card className="overflow-hidden">
      <div className={`${bgColor} p-3`}>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <CardContent className="pt-3 pb-4 px-4">
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-sm text-muted-foreground">{label}</div>
      </CardContent>
    </Card>
  );
}
