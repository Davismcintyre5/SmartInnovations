import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Menu, Sun, Moon, LogOut, User as UserIcon, LayoutDashboard, Shield } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Drawer } from '@/components/ui/Drawer';
import { Dropdown, DropdownItem, DropdownSeparator } from '@/components/ui/Dropdown';
import { useAuth } from '@/context/AuthContext';
import { useSite } from '@/context/SiteContext';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/utils/cn';

const NAV = [
  { to: '/innovations', label: 'Innovations' },
  { to: '/ideas', label: 'Ideas' },
  { to: '/about', label: 'About' },
];

export function PublicHeader() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { settings } = useSite();
  const { resolvedTheme, toggle } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const themeButton = (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
      {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </Button>
  );

  const authBlock = isAuthenticated && user ? (
    <Dropdown
      trigger={
        <button className="flex items-center gap-2 rounded-full">
          <Avatar src={user.avatarUrl} name={user.fullName} size="sm" />
        </button>
      }
    >
      <div className="px-3 py-2 text-sm font-medium text-gray-900 dark:text-gray-100">{user.fullName}</div>
      <DropdownSeparator />
      <DropdownItem onClick={() => navigate(isAdmin ? '/admin' : '/portal')}>
        <LayoutDashboard size={16} /> {isAdmin ? 'Admin Panel' : 'My Portal'}
      </DropdownItem>
      <DropdownItem onClick={() => navigate('/portal/profile')}>
        <UserIcon size={16} /> Profile
      </DropdownItem>
      {isAdmin && (
        <DropdownItem onClick={() => navigate('/admin')}>
          <Shield size={16} /> Admin
        </DropdownItem>
      )}
      <DropdownSeparator />
      <DropdownItem danger onClick={handleLogout}>
        <LogOut size={16} /> Sign out
      </DropdownItem>
    </Dropdown>
  ) : (
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>Sign in</Button>
      {settings?.registrationOpen && (
        <Button size="sm" onClick={() => navigate('/register')}>Get started</Button>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/80 backdrop-blur dark:border-gray-800 dark:bg-gray-950/80">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-8">
          <Logo size="md" />
          <nav className="hidden md:flex items-center gap-6">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  cn(
                    'text-sm font-medium transition-colors',
                    isActive
                      ? 'text-brand-500'
                      : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
                  )
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1">
          {themeButton}
          <div className="hidden md:block">{authBlock}</div>
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </Button>
        </div>
      </div>
      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} side="right">
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 flex flex-col gap-2">
          {isAuthenticated && user ? (
            <>
              <Button variant="outline" fullWidth onClick={() => { setMobileOpen(false); navigate('/portal'); }}>
                <LayoutDashboard size={16} /> My Portal
              </Button>
              <Button variant="ghost" fullWidth onClick={() => { setMobileOpen(false); handleLogout(); }}>
                <LogOut size={16} /> Sign out
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" fullWidth onClick={() => { setMobileOpen(false); navigate('/login'); }}>Sign in</Button>
              {settings?.registrationOpen && (
                <Button fullWidth onClick={() => { setMobileOpen(false); navigate('/register'); }}>Get started</Button>
              )}
            </>
          )}
        </div>
      </Drawer>
    </header>
  );
}