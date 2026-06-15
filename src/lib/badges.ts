import { LucideIcon, Trophy, Flame, Map, Zap, Footprints, Crown, Globe, Target, Lock } from 'lucide-react';

export interface UserStats {
  total_territory: number;
  total_distance: number;
  runs_count: number;
  current_streak: number;
  longest_streak: number;
  territory_count: number;
  map_style_count: number;
  rank?: number;
  avg_pace?: number; // min/km
}

export interface Badge {
  key: string;
  name: string;
  description: string;
  icon: LucideIcon;
  color: string;
  bgColor: string;
  condition: (stats: UserStats) => boolean;
}

export const BADGES: Badge[] = [
  {
    key: 'first_capture',
    name: 'First Capture',
    description: 'Claimed your first territory',
    icon: Map,
    color: 'text-blue-600',
    bgColor: 'bg-blue-100 dark:bg-blue-900/30',
    condition: (stats) => stats.territory_count >= 1,
  },
  {
    key: 'week_warrior',
    name: 'Week Warrior',
    description: 'Achieved a 7-day streak',
    icon: Flame,
    color: 'text-orange-600',
    bgColor: 'bg-orange-100 dark:bg-orange-900/30',
    condition: (stats) => stats.current_streak >= 7 || stats.longest_streak >= 7,
  },
  {
    key: 'explorer',
    name: 'Explorer',
    description: 'Claimed 5+ territories',
    icon: Globe,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
    condition: (stats) => stats.territory_count >= 5,
  },
  {
    key: 'speed_demon',
    name: 'Speed Demon',
    description: 'Maintained sub-5min/km pace',
    icon: Zap,
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-100 dark:bg-yellow-900/30',
    condition: (stats) => stats.avg_pace !== undefined && stats.avg_pace < 5,
  },
  {
    key: 'marathoner',
    name: 'Marathoner',
    description: '42+ km total distance',
    icon: Footprints,
    color: 'text-purple-600',
    bgColor: 'bg-purple-100 dark:bg-purple-900/30',
    condition: (stats) => stats.total_distance >= 42,
  },
  {
    key: 'king_of_hill',
    name: 'King of the Hill',
    description: 'Ranked #1 on the leaderboard',
    icon: Crown,
    color: 'text-amber-600',
    bgColor: 'bg-amber-100 dark:bg-amber-900/30',
    condition: (stats) => stats.rank === 1,
  },
  {
    key: 'globetrotter',
    name: 'Globetrotter',
    description: 'Claimed territory on 3+ map styles',
    icon: Map,
    color: 'text-cyan-600',
    bgColor: 'bg-cyan-100 dark:bg-cyan-900/30',
    condition: (stats) => stats.map_style_count >= 3,
  },
  {
    key: 'precision',
    name: 'Precision',
    description: 'Perfect loop closure (<1m gap)',
    icon: Target,
    color: 'text-rose-600',
    bgColor: 'bg-rose-100 dark:bg-rose-900/30',
    condition: (stats) => false, // Future feature
  },
];

/**
 * Get all badges with their earned/locked status
 */
export function getBadgesWithStatus(stats: UserStats): Array<Badge & { earned: boolean }> {
  return BADGES.map((badge) => ({
    ...badge,
    earned: badge.condition(stats),
  }));
}

/**
 * Get only earned badges
 */
export function getEarnedBadges(stats: UserStats): Badge[] {
  return BADGES.filter((badge) => badge.condition(stats));
}