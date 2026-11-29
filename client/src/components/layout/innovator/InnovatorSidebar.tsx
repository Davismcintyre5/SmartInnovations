import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Lightbulb, BookOpen, Handshake, MessageSquare, Bell, User, Settings } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/utils/cn';

const ITEMS = [
  { to: '/portal', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/portal/innovations', label: 'My Innovations', icon: Lightbulb },
  { to: '/portal/ideas', label: 'Ideas', icon: BookOpen },
  { to: '/portal/collaborations', label: 'Collaborations', icon: Handshake },
  { to: '/portal/conversations', label: 'Conversations', icon: MessageSquare },
  { to: '/portal/notifications', label: 'Notifications', icon: Bell },
  { to: '/portal/profile', label: 'Profile', icon: User },
  { to: '/portal/settings', label: 'Settings', icon: Settings },
];

export function InnovatorSidebar() {
  return (
    <aside className="hidden h-full lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
      <div className="flex h-16 shrink-0 items-center border-b border-gray-200 px-4 dark:border-gray-800">
        <Logo size="sm" href="/portal" />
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
                  ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400'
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