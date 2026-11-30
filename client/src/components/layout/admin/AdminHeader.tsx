import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Sun, Moon, Bell, LogOut, Settings, Home, HeartPulse, LayoutDashboard } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Dropdown, DropdownItem, DropdownSeparator } from '@/components/ui/Dropdown';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useUnreadCount } from '@/hooks/useUnreadCount';
import { useSocket } from '@/context/SocketContext';

interface Props {
  onMenuClick: () => void;
}

export function AdminHeader({ onMenuClick }: Props) {
  const { user, logout } = useAuth();
  const { resolvedTheme, toggle } = useTheme();
  const { count } = useUnreadCount();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [bellPulse, setBellPulse] = useState(0);

  useEffect(() => {
    if (!socket) return;
    const onNotif = () => setBellPulse((n) => n + 1);
    socket.on('notification', onNotif);
    return () => { socket.off('notification', onNotif); };
  }, [socket]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="z-30 shrink-0 border-b border-gray-200 bg-white/80 backdrop-blur dark:border-gray-800 dark:bg-gray-950/80">
      <div className="flex h-16 items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenuClick} aria-label="Open menu">
            <Menu size={20} />
          </Button>
          <div className="flex items-center gap-2 lg:hidden">
            <Logo size="sm" href="/admin" />
            <Badge variant="warning">Admin</Badge>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
            {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/admin/notifications')}
            aria-label="Notifications"
            className="relative"
          >
            <Bell size={18} />
            {count > 0 && (
              <span
                key={bellPulse}
                className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white"
              >
                {count > 99 ? '99+' : count}
              </span>
            )}
          </Button>
          <Dropdown
            trigger={
              <button className="ml-1 flex items-center gap-2 rounded-full">
                <Avatar src={user?.avatarUrl} name={user?.fullName ?? '?'} size="sm" />
              </button>
            }
          >
            <div className="px-3 py-2">
              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{user?.fullName}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{user?.email}</div>
            </div>
            <DropdownSeparator />
            <DropdownItem onClick={() => navigate('/portal')}><LayoutDashboard size={16} /> Innovator Portal</DropdownItem>
            <DropdownItem onClick={() => navigate('/admin/settings')}><Settings size={16} /> Settings</DropdownItem>
            <DropdownItem onClick={() => navigate('/admin/health')}><HeartPulse size={16} /> System Health</DropdownItem>
            <DropdownItem onClick={() => navigate('/')}><Home size={16} /> Back to site</DropdownItem>
            <DropdownSeparator />
            <DropdownItem danger onClick={handleLogout}><LogOut size={16} /> Sign out</DropdownItem>
          </Dropdown>
        </div>
      </div>
    </header>
  );
}