import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Lightbulb, BookOpen, Handshake, MessageSquare, Bell, User, Settings } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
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

interface Props {
  open: boolean;
  onClose: () => void;
}

export function InnovatorMobileNav({ open, onClose }: Props) {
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
    </Drawer>
  );
}