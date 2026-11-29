import { useEffect, useState, useCallback } from 'react';
import {
  Server, Database, Wifi, Cloud, Mail, HeartPulse, RefreshCw,
  Activity, MessageSquare, Layers,
} from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { Alert } from '@/components/ui/Alert';
import { formatDateTime } from '@/utils/formatDate';
import { getHealth } from '@/api/admin/health';
import type { AdminHealth } from '@/types';

const OK = ['up', 'configured', 'healthy'];

function Dot({ status }: { status: string }) {
  const ok = OK.includes(status);
  const warn = status === 'skip';
  return (
    <span
      className={`inline-block h-2 w-2 rounded-full ${
        ok ? 'bg-emerald-500' : warn ? 'bg-gray-400' : 'bg-red-500'
      }`}
    />
  );
}

function Badge({ color = 'gray', children }: { color?: 'green' | 'red' | 'yellow' | 'blue' | 'gray'; children: React.ReactNode }) {
  const c: Record<string, string> = {
    green: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    red: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
    yellow: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    gray: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/20',
  };
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${c[color]}`}>{children}</span>;
}

function Stat({ label, value, hint }: { label: string; value?: string | number | null; hint?: string }) {
  return (
    <div>
      <p className="text-[10px] font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-0.5 truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{value ?? '—'}</p>
      {hint && <p className="mt-0.5 truncate text-[10px] text-gray-400 dark:text-gray-500">{hint}</p>}
    </div>
  );
}

function Detail({ label, value, mono }: { label: string; value?: string | number | null; mono?: boolean }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <div className="flex justify-between gap-3">
      <dt className="shrink-0 text-xs text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className={`truncate text-right text-xs text-gray-900 dark:text-gray-100 ${mono ? 'font-mono' : ''}`} title={String(value)}>
        {value}
      </dd>
    </div>
  );
}

function ServiceCard({
  icon: Icon, title, status, children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  status: string;
  children: React.ReactNode;
}) {
  const ok = OK.includes(status);
  const warn = status === 'skip';
  return (
    <Card>
      <CardBody>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon className="h-5 w-5 text-gray-500 dark:text-gray-400" />
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
          </div>
          <div className="flex items-center gap-2">
            <Dot status={status} />
            <Badge color={ok ? 'green' : warn ? 'gray' : 'red'}>{status}</Badge>
          </div>
        </div>
        <dl className="space-y-2 text-sm">{children}</dl>
      </CardBody>
    </Card>
  );
}

export default function HealthPage() {
  const [data, setData] = useState<AdminHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await getHealth();
      setData(res);
      setLastUpdated(new Date());
    } catch (e) {
      if (!silent) setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), 30000);
    return () => clearInterval(t);
  }, [load]);

  if (loading && !data) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!data) return null;

  const s = data.server;
  const healthy = data.status === 'healthy';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">System Health</h1>
            <Badge color={healthy ? 'green' : 'yellow'}>{data.status}</Badge>
            <Badge color="blue">{data.overall.up}/{data.overall.total} services</Badge>
          </div>
          {lastUpdated && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Updated {lastUpdated.toLocaleTimeString()} · auto-refresh 30s</p>}
        </div>
        <Button variant="outline" onClick={() => load()} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </Button>
      </div>

      <Card>
        <CardBody>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-5 w-5 text-gray-500 dark:text-gray-400" />
              <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{s.url}</span>
            </div>
            <div className="flex items-center gap-2">
              <Dot status={s.status} />
              <Badge color="green">{s.status}</Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Version" value={s.version} />
            <Stat label="Node" value={s.node} />
            <Stat label="Environment" value={s.env} />
            <Stat label="Hostname" value={s.hostname} />
            <Stat label="Platform" value={s.platformFull} hint={`arch: ${s.arch}`} />
            <Stat label="Uptime" value={s.uptimeHuman} hint={`${s.uptimeSeconds.toLocaleString()}s`} />
            <Stat label="Started" value={formatDateTime(s.startedAt)} />
            <Stat label="PID" value={s.pid} />
            <Stat label="CPU" value={`${s.cpu.cores} cores`} hint={s.cpu.model} />
            <Stat label="Load (1/5/15)" value={s.cpu.loadAvg.map((v) => v.toFixed(2)).join(' / ')} />
            <Stat label="Memory (RSS)" value={`${s.memory.rssMb} MB`} hint={`heap ${s.memory.heapUsedMb}/${s.memory.heapTotalMb} MB`} />
            <Stat label="System memory" value={`${s.memory.freeSystemMb} / ${s.memory.totalSystemMb} MB`} hint={`${Math.round(((s.memory.totalSystemMb - s.memory.freeSystemMb) / s.memory.totalSystemMb) * 100)}% used`} />
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <ServiceCard icon={Database} title="Database" status={data.database.status}>
          <Detail label="Type" value={data.database.type} />
          <Detail label="Name" value={data.database.database} />
          <Detail label="Host" value={data.database.host} mono />
          <Detail label="Collections" value={data.database.collections} />
          <Detail label="Documents" value={(data.database.documents ?? 0).toLocaleString()} />
          {data.database.pingMs != null && <Detail label="Ping" value={`${data.database.pingMs} ms`} />}
        </ServiceCard>

        <ServiceCard icon={Wifi} title="Redis" status={data.redis.status}>
          <Detail label="Enabled" value={data.redis.enabled ? 'Yes' : 'No'} />
          <Detail label="Host" value={data.redis.host} mono />
          {data.redis.memoryUsed && <Detail label="Memory" value={data.redis.memoryUsed} />}
        </ServiceCard>

        <ServiceCard icon={Cloud} title="Cloudinary" status={data.cloudinary.status}>
          <Detail label="Cloud" value={data.cloudinary.cloud} />
          <Detail label="Folder" value={data.cloudinary.folder} mono />
          <Detail label="SDK" value={data.cloudinary.sdk} />
        </ServiceCard>

        <ServiceCard icon={Mail} title="HDM Bridge" status={data.hdmBridge.status}>
          <Detail label="From" value={data.hdmBridge.fromEmail} />
          <Detail label="Name" value={data.hdmBridge.fromName} />
          <Detail label="SMS" value={data.hdmBridge.smsEnabled ? `enabled (${data.hdmBridge.smsSender})` : 'disabled'} />
        </ServiceCard>

        <ServiceCard icon={HeartPulse} title="HDM AI" status={data.hdmai.status}>
          <Detail label="Model" value={data.hdmai.model} />
        </ServiceCard>

        {data.counts && !('error' in data.counts) && (
          <ServiceCard icon={Layers} title="Data" status="up">
            <Detail label="Users" value={data.counts.users.toLocaleString()} />
            <Detail label="Innovations" value={data.counts.innovations.toLocaleString()} />
            <Detail label="Ideas" value={data.counts.ideas.toLocaleString()} />
            <Detail label="Conversations" value={data.counts.conversations.toLocaleString()} />
            <Detail label="Messages" value={data.counts.messages.toLocaleString()} />
            <Detail label="Messages (24h)" value={data.counts.messages24h.toLocaleString()} />
            <Detail label="Backups" value={data.counts.backups.toLocaleString()} />
          </ServiceCard>
        )}

        <ServiceCard icon={Activity} title="Rate Limit" status="up">
          <Detail label="Window" value={`${data.config.rateLimit.windowMs / 1000}s`} />
          <Detail label="Max" value={data.config.rateLimit.max} />
          <Detail label="Auth max" value={data.config.rateLimit.authMax} />
        </ServiceCard>

        <ServiceCard icon={MessageSquare} title="Keep-alive" status={data.config.keepAlive.enabled ? 'up' : 'skip'}>
          <Detail label="Enabled" value={data.config.keepAlive.enabled ? 'Yes' : 'No'} />
          <Detail label="Verbose" value={data.config.keepAlive.verbose ? 'Yes' : 'No'} />
        </ServiceCard>
      </div>

      <Card>
        <CardBody>
          <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-gray-100">CORS Origins</h3>
          {data.cors.length ? (
            <ul className="space-y-1">
              {data.cors.map((o) => (
                <li key={o} className="flex items-center gap-2 text-xs font-mono text-gray-600 dark:text-gray-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {o}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-gray-400">No origins configured</p>
          )}
        </CardBody>
      </Card>

      <p className="text-center text-xs text-gray-400 dark:text-gray-500">
        Server timestamp: {formatDateTime(data.timestamp)} · checked in {data.checkedInMs}ms
      </p>
    </div>
  );
}