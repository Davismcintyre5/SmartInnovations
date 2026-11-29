import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Lightbulb, BookOpen, Eye, ArrowRight } from 'lucide-react';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton';
import { Alert } from '@/components/ui/Alert';
import { formatNumber } from '@/utils/formatNumber';
import * as dashboardApi from '@/api/admin/dashboard';
import type { AdminStats } from '@/types';

export default function DashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dashboardApi.getStats()
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
      </div>
    </div>
  );

  if (error) return <Alert variant="danger" title="Error">{error}</Alert>;
  if (!stats) return null;

  const cards = [
    { label: 'Users', value: stats.users.total, hint: `${stats.users.pending} pending`, icon: Users, link: '/admin/users' },
    { label: 'Innovations', value: stats.innovations.total, hint: `${stats.innovations.pending} pending`, icon: Lightbulb, link: '/admin/innovations' },
    { label: 'Ideas', value: stats.ideas.total, hint: `${stats.ideas.pending} pending`, icon: BookOpen, link: '/admin/ideas' },
    { label: 'Total Views', value: stats.views.total, hint: `${formatNumber(stats.views.total)} across platform`, icon: Eye },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Overview of platform activity</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          const content = (
            <Card hover={!!c.link} className="h-full">
              <CardBody>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{c.label}</p>
                    <p className="mt-1 text-2xl font-semibold text-gray-900 dark:text-gray-100">{formatNumber(c.value)}</p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{c.hint}</p>
                  </div>
                  <Icon size={24} className="text-brand-500" />
                </div>
              </CardBody>
            </Card>
          );
          return c.link ? <Link key={c.label} to={c.link}>{content}</Link> : <div key={c.label}>{content}</div>;
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Top viewed innovations</CardTitle>
            <Link to="/admin/innovations" className="text-sm text-brand-500 hover:underline flex items-center gap-1">
              View all <ArrowRight size={14} />
            </Link>
          </CardHeader>
          <CardBody>
            {stats.views.topViewed.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No published innovations yet</p>
            ) : (
              <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                {stats.views.topViewed.map((inn) => (
                  <li key={inn.id} className="flex items-center justify-between py-2">
                    <Link to={`/admin/innovations/${inn.id}`} className="text-sm text-gray-900 hover:text-brand-500 dark:text-gray-100 truncate">
                      {inn.title}
                    </Link>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{formatNumber(inn.views)} views</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Pending actions</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            <Link to="/admin/users?status=pending" className="flex items-center justify-between text-sm hover:text-brand-500">
              <span className="text-gray-700 dark:text-gray-300">Users awaiting approval</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">{stats.users.pending}</span>
            </Link>
            <Link to="/admin/innovations?status=pending" className="flex items-center justify-between text-sm hover:text-brand-500">
              <span className="text-gray-700 dark:text-gray-300">Innovations pending</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">{stats.innovations.pending}</span>
            </Link>
            <Link to="/admin/ideas?status=pending" className="flex items-center justify-between text-sm hover:text-brand-500">
              <span className="text-gray-700 dark:text-gray-300">Ideas pending</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">{stats.ideas.pending}</span>
            </Link>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-700 dark:text-gray-300">Collab requests</span>
              <span className="font-semibold text-gray-900 dark:text-gray-100">{stats.collaborationPending}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-700 dark:text-gray-300">Conversations</span>
              <span className="font-semibold text-gray-900 dark:text-gray-100">{stats.conversations}</span>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Recent users</CardTitle></CardHeader>
          <CardBody>
            <ul className="divide-y divide-gray-200 dark:divide-gray-800">
              {stats.recent.users.map((u) => (
                <li key={u.id} className="flex items-center justify-between py-2">
                  <div>
                    <Link to={`/admin/users/${u.id}`} className="text-sm font-medium text-gray-900 hover:text-brand-500 dark:text-gray-100">{u.fullName}</Link>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{u.email}</p>
                  </div>
                  <StatusBadge status={u.status} />
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Recent innovations</CardTitle></CardHeader>
          <CardBody>
            <ul className="divide-y divide-gray-200 dark:divide-gray-800">
              {stats.recent.innovations.map((inn) => (
                <li key={inn.id} className="flex items-center justify-between py-2">
                  <Link to={`/admin/innovations/${inn.id}`} className="text-sm font-medium text-gray-900 hover:text-brand-500 dark:text-gray-100 truncate">{inn.title}</Link>
                  <StatusBadge status={inn.status} />
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}