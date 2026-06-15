'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/dashboard';
  const { user, login, loading } = useAuth();
  const [username, setUsername] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      router.push(redirectTo);
    }
  }, [user, loading, router, redirectTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login(username);
      router.push(redirectTo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950">
        <div className="animate-pulse font-medium text-emerald-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950 p-4">
      <Card className="w-full max-w-md border-gray-800 bg-gray-900/90 shadow-2xl shadow-black/40">
        <CardHeader className="space-y-2 text-center">
          <CardTitle className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-4xl font-bold text-transparent">
            LoopClaim
          </CardTitle>
          <CardDescription className="text-lg text-gray-400">Claim your turf</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="username" className="text-sm font-medium text-gray-300">
                Username
              </label>
              <Input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full border-gray-700 bg-gray-950 py-6 text-center text-lg text-gray-50"
                autoComplete="username"
                autoFocus
                disabled={isSubmitting}
              />
            </div>
            {error && (
              <p className="text-center text-sm text-red-400">{error}</p>
            )}
            <Button
              type="submit"
              className={cn(
                'w-full bg-emerald-600 py-6 text-lg font-semibold hover:bg-emerald-500',
                isSubmitting && 'cursor-not-allowed opacity-50'
              )}
              disabled={isSubmitting || !username.trim()}
            >
              {isSubmitting ? 'Entering...' : 'Enter LoopClaim'}
            </Button>
          </form>
          <p className="mt-4 text-center text-xs text-gray-500">
            No password needed. Just pick a username and start claiming!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gray-950">
          <div className="animate-pulse font-medium text-emerald-400">Loading...</div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
