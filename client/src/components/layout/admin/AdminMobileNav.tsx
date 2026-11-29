import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Users, Lightbulb, BookOpen, Layers, Scale,
  Settings, DatabaseBackup, MessageSquare, HeartPulse,
} from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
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

interface Props {
  open: boolean;
  onClose: () => void;
}

export function AdminMobileNav({ open, onClose }: Props) {
  return (
    <Drawer open={open} onClose={onClose} side="left">
      <nav className="space-y-1">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium',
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
    </Drawer>
  );
}