'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, Map, Trophy, User } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: Activity },
  { href: '/map', label: 'Map', icon: Map },
  { href: '/leaderboard', label: 'Leaders', icon: Trophy },
  { href: '/profile', label: 'Profile', icon: User },
] as const;

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="z-30 shrink-0 border-t border-gray-800 bg-gray-950">
      <div className="mx-auto flex max-w-lg justify-around py-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-col items-center gap-1 p-2',
                active ? 'text-emerald-600' : 'text-muted-foreground'
              )}
            >
              <Icon className="size-5" />
              <span className={cn('text-xs', active && 'font-medium')}>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
