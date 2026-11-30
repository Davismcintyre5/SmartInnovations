import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Eye, Lightbulb, ThumbsUp } from 'lucide-react';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';
import * as profileApi from '@/api/innovator/profile';
import { formatNumber } from '@/utils/formatNumber';
import type { InnovatorStats } from '@/types';

export default function DashboardPage() {
  const { user, fullUser } = useAuth();
  const [stats, setStats] = useState<InnovatorStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await profileApi.getMyStats());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadStats(); }, [loadStats]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => <SkeletonCard key={item} />)}
        </div>
      </div>
    );
  }

  const firstName = (user?.fullName || 'innovator').trim().split(/\s+/)[0];
  const profileItems = [
    fullUser?.avatarUrl,
    fullUser?.profession,
    fullUser?.field,
    fullUser?.bio,
    fullUser?.skills?.length,
  ];
  const completion = Math.round((profileItems.filter(Boolean).length / profileItems.length) * 100);
  const cards = stats ? [
    {
      label: 'Innovations',
      value: stats.innovations.total,
      hint: `${formatNumber(stats.innovations.published)} published`,
      icon: Lightbulb,
      color: 'text-amber-500',
    },
    {
      label: 'Ideas',
      value: stats.ideas.total,
      hint: `${formatNumber(stats.ideas.published)} published`,
      icon: Lightbulb,
      color: 'text-violet-500',
    },
    {
      label: 'Project views',
      value: stats.views,
      hint: 'Across your innovations',
      icon: Eye,
      color: 'text-sky-500',
    },
    {
      label: 'Likes received',
      value: stats.likesReceived,
      hint: 'Across your ideas',
      icon: ThumbsUp,
      color: 'text-rose-500',
    },
  ] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-brand-600 dark:text-brand-400">Innovator portal</p>
          <h1 className="mt-1 text-2xl font-semibold text-gray-900 dark:text-gray-100">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Here’s an overview of your work and community activity.
          </p>
        </div>
        <Button variant="outline" onClick={() => void loadStats()}>
          Refresh dashboard
        </Button>
      </div>

      {error && (
        <Alert variant="danger" title="Could not load dashboard">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={() => void loadStats()}>Try again</Button>
          </div>
        </Alert>
      )}

      {stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map(({ label, value, hint, icon: Icon, color }) => (
              <Card key={label}>
                <CardBody>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
                      <p className="mt-2 text-3xl font-semibold text-gray-900 dark:text-gray-100">
                        {formatNumber(value)}
                      </p>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{hint}</p>
                    </div>
                    <Icon size={24} className={color} />
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Collaboration activity</CardTitle>
              </CardHeader>
              <CardBody>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Requests received</p>
                    <p className="mt-1 text-2xl font-semibold text-gray-900 dark:text-gray-100">
                      {formatNumber(stats.collaboration.inbox)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Awaiting your response</p>
                    <p className="mt-1 text-2xl font-semibold text-amber-600 dark:text-amber-400">
                      {formatNumber(stats.collaboration.pending)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Requests sent</p>
                    <p className="mt-1 text-2xl font-semibold text-gray-900 dark:text-gray-100">
                      {formatNumber(stats.collaboration.sent)}
                    </p>
                  </div>
                </div>
                <Link
                  to="/portal/collaborations"
                  className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
                >
                  View collaborations <ArrowRight size={15} />
                </Link>
              </CardBody>
            </Card>

            <Card>
              <CardHeader><CardTitle>Profile strength</CardTitle></CardHeader>
              <CardBody>
                <div className="flex items-center gap-3">
                  <Avatar src={fullUser?.avatarUrl} name={fullUser?.fullName ?? user?.fullName ?? '?'} size="md" />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-gray-900 dark:text-gray-100">
                      {fullUser?.fullName ?? user?.fullName}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{completion}% complete</p>
                  </div>
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-all"
                    style={{ width: `${completion}%` }}
                  />
                </div>
                <Link
                  to="/portal/profile"
                  className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
                >
                  Complete your profile <ArrowRight size={15} />
                </Link>
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Keep up with your community</CardTitle></CardHeader>
            <CardBody className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Bell size={20} className="mt-0.5 text-brand-500" />
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">Stay on top of updates</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Check new notifications and account activity.
                  </p>
                </div>
              </div>
              <Link
                to="/portal/notifications"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-gray-300 px-4 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-100 dark:hover:bg-gray-800"
              >
                <Bell size={16} /> View notifications
              </Link>
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}
