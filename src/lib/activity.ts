import { Territory } from './territories';
import { Badge, getEarnedBadges } from './badges';
import { territoryBelongsToUser } from './local-territories';

export type ActivityType = 'claim' | 'badge' | 'reclaim';

export interface Activity {
  id: string;
  type: ActivityType;
  description: string;
  timestamp: string;
  icon: string;
  color: string;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

function timeAgo(isoString: string): string {
  const now = new Date();
  const then = new Date(isoString);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Format area in km²
 */
function formatArea(squareMeters: number): string {
  const sqKm = squareMeters / 1_000_000;
  if (sqKm < 0.001) {
    return `${(sqKm * 1000000).toFixed(0)} m²`;
  }
  if (sqKm < 1) {
    return `${(sqKm * 1000).toFixed(1)}k m²`;
  }
  return `${sqKm.toFixed(2)} km²`;
}

/**
 * Generate mock activity feed from territories and earned badges
 */
export function generateActivityFeed(
  territories: Territory[],
  user: { id: string; username: string },
  earnedBadges: Badge[]
): Activity[] {
  const activities: Activity[] = [];
  const now = Date.now();

  const userTerritories = territories.filter((t) => territoryBelongsToUser(t, user));
  userTerritories.forEach((territory, index) => {
    // Distribute timestamps over the past week
    const hoursAgo = (userTerritories.length - index) * 12 + Math.random() * 6;
    const timestamp = new Date(now - hoursAgo * 3600000).toISOString();

    activities.push({
      id: generateId(),
      type: 'claim',
      description: `Claimed ${formatArea(territory.area)} territory`,
      timestamp,
      icon: 'map',
      color: 'text-emerald-600',
    });
  });

  // Generate badge unlock activities
  earnedBadges.forEach((badge, index) => {
    // Badges unlocked after claims
    const territoryCount = userTerritories.length;
    if (index < territoryCount) {
      const hoursAgo = (territoryCount - index) * 8 + Math.random() * 4;
      const timestamp = new Date(now - hoursAgo * 3600000).toISOString();

      activities.push({
        id: generateId(),
        type: 'badge',
        description: `Unlocked "${badge.name}" badge`,
        timestamp,
        icon: 'trophy',
        color: 'text-amber-600',
      });
    }
  });

  // Sort by timestamp descending (newest first)
  activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Limit to 15 most recent
  return activities.slice(0, 15);
}

/**
 * Get human-readable time ago string
 */
export { timeAgo };