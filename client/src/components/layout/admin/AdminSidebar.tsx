import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Users, Lightbulb, BookOpen, Layers, Scale,
  Settings, DatabaseBackup, MessageSquare, HeartPulse,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

const ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/innovations', label: 'Innovations', icon: Lightbulb },
  { to: '/admin/ideas', label: 'Ideas', icon: BookOpen },
  { to: '/admin/fields', label: 'Fields', icon: Layers },
  { to: '/admin/legal', label: 'Legal', icon: Scale },
  { to: '/admin/conversations', label: 'Conversations', icon: MessageSquare },
  { to: '/admin/backups', label: 'Backups', icon: DatabaseBackup },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
  { to: '/admin/health', label: 'System Health', icon: HeartPulse },
];

export function AdminSidebar() {
  return (
    <aside className="hidden h-full lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-gray-200 px-4 dark:border-gray-800">
        <Logo size="sm" href="/admin" />
        <Badge variant="warning">Admin</Badge>
      </div>
      <nav className="flex-1 overflow-y-auto space-y-1 px-3 py-4 scrollbar-thin">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400'
                  : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
              )
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}