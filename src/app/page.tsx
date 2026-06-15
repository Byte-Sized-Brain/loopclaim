'use client';

import Link from 'next/link';
import { ArrowRight, Map, Route, Trophy, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';

const FEATURES = [
  {
    icon: Route,
    title: 'Draw your loop',
    description: 'Trace a closed route on the map or upload a GPX file from your run.',
  },
  {
    icon: Map,
    title: 'Claim territory',
    description: 'Turn every loop into turf you own — visible to everyone on the map.',
  },
  {
    icon: Trophy,
    title: 'Climb the ranks',
    description: 'Compete on the leaderboard and grow your claimed area over time.',
  },
  {
    icon: Upload,
    title: 'No gear required',
    description: 'Pick a username and start. No password, no setup, just run and claim.',
  },
];

export default function LandingPage() {
  const { user, loading } = useAuth();
  const ctaHref = user ? '/dashboard' : '/login';
  const ctaLabel = user ? 'Open app' : 'Try it out';

  return (
    <div className="relative min-h-screen overflow-hidden bg-gray-950 text-gray-50">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/30 via-gray-950 to-gray-950" />
      <div className="pointer-events-none absolute -right-32 top-32 size-96 rounded-full bg-emerald-600/10 blur-3xl" />
      <div className="pointer-events-none absolute -left-32 bottom-32 size-96 rounded-full bg-teal-500/10 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-8 sm:px-6">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-600">
              <Route className="size-5 text-white" />
            </div>
            <span className="text-lg font-bold">LoopClaim</span>
          </div>
          {!loading && user && (
            <Link href="/dashboard">
              <Button variant="outline" size="sm" className="border-gray-700">
                Dashboard
              </Button>
            </Link>
          )}
        </header>

        <main className="flex flex-1 flex-col justify-center py-12 sm:py-20">
          <div className="max-w-2xl">
            <p className="mb-4 text-sm font-medium uppercase tracking-widest text-emerald-400">
              Territory capture for runners
            </p>
            <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Run a loop.
              <span className="block bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                Claim your turf.
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-gray-400">
              Every closed route becomes yours on the map. Draw, upload, claim — and see
              who owns the streets.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link href={ctaHref}>
                <Button
                  size="lg"
                  className="h-12 bg-emerald-600 px-8 text-base hover:bg-emerald-500"
                  disabled={loading}
                >
                  {ctaLabel}
                  <ArrowRight className="ml-2 size-5" />
                </Button>
              </Link>
              <Link href="/leaderboard">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 border-gray-700 px-8 text-base hover:bg-gray-900"
                >
                  View leaderboard
                </Button>
              </Link>
            </div>
          </div>

          <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:mt-24">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 backdrop-blur-sm"
              >
                <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-emerald-950 text-emerald-400">
                  <Icon className="size-5" />
                </div>
                <h2 className="font-semibold">{title}</h2>
                <p className="mt-1 text-sm text-gray-400">{description}</p>
              </div>
            ))}
          </section>
        </main>

        <footer className="py-6 text-center text-xs text-gray-600">
          LoopClaim — claim your turf by running closed loops
        </footer>
      </div>
    </div>
  );
}
