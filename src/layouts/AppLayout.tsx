import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarClock,
  CheckCheck,
  CreditCard,
  FileCheck2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Shield,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { RouteId } from '../types';
import { formatDateTime } from '../utils/format';
import { GlobalSearch } from '../components/GlobalSearch';

interface NavItem {
  id: RouteId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'holders', label: 'Policy Holders', icon: Users },
  { id: 'policies', label: 'Policies', icon: FileText },
  { id: 'premiums', label: 'Premiums', icon: CreditCard },
  { id: 'renewals', label: 'Renewals', icon: CalendarClock },
  { id: 'claims', label: 'Claims', icon: FileCheck2 },
  { id: 'communications', label: 'Communications', icon: MessageSquare },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<RouteId, string> = {
  dashboard: 'Dashboard Overview',
  holders: 'Policy Holders',
  'holder-detail': 'Policy Holder Profile',
  policies: 'Policy Issuance & Registry',
  premiums: 'Premium Collection',
  renewals: 'Renewal Management',
  claims: 'Claim Processing',
  communications: 'Communication Center',
  reports: 'Reports & Analytics',
  settings: 'Settings & Data Backup',
};

export function AppLayout({ children }: { children: React.ReactNode }) {
  const {
    currentUser,
    activeRoute,
    canAccess,
    navigate,
    logout,
    data,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = data.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const allowedNavItems = NAV_ITEMS.filter((item) => canAccess(item.id));

  const isNavActive = (id: RouteId) =>
    activeRoute === id || (id === 'holders' && activeRoute === 'holder-detail');

  const handleNavClick = (id: RouteId) => {
    navigate(id);
    setSidebarOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#F8F7FC] text-[#1F2937] dark:bg-[#0E0D14] dark:text-[#F1EFFA]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[252px] flex-col border-r border-[#E5E0F5] bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 dark:border-[#2A263D] dark:bg-[#14121D] no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-[#E5E0F5] px-5 dark:border-[#2A263D]">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7C3AED] text-white shrink-0">
              <Shield className="h-4.5 w-4.5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-[#1F2937] whitespace-nowrap dark:text-[#F1EFFA]">
              PolicyPro
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1 text-[#6B7280] hover:bg-[#EDE7FF] hover:text-[#7C3AED] lg:hidden dark:text-[#9E97B8] dark:hover:bg-[#241F35]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
          <div className="space-y-1">
            {allowedNavItems.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#EDE7FF] text-[#6D28D9] dark:bg-[#281F42] dark:text-[#D8B4FE]'
                      : 'text-[#4B5563] hover:bg-[#F3EFFC] hover:text-[#1F2937] dark:text-[#A9A2C2] dark:hover:bg-[#1E1B2B] dark:hover:text-[#F1EFFA]'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Quiet sidebar footer info */}
        <div className="border-t border-[#E5E0F5] px-5 py-4 dark:border-[#2A263D]">
          <p className="text-xs font-medium text-[#1F2937] dark:text-[#E5E1F5]">
            Data Alcott Systems
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#9E97B8]">
            WD-LIC-002 · DAS-LIC-002
          </p>
          <p className="mt-2 text-[11px] leading-snug text-[#6B7280] dark:text-[#8E86AB]">
            Simulated frontend demo. Data persists locally.
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E5E0F5] bg-white/95 px-4 backdrop-blur-sm sm:px-6 dark:border-[#2A263D] dark:bg-[#14121D]/95 no-print">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E0F5] text-[#374151] hover:bg-[#EDE7FF] hover:text-[#7C3AED] lg:hidden dark:border-[#2A263D] dark:text-[#D1CBE3] dark:hover:bg-[#241F35]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="hidden truncate font-display text-base font-semibold text-[#1F2937] md:block lg:text-lg dark:text-[#F1EFFA]">
              {ROUTE_TITLES[activeRoute]}
            </h1>
            <div className="flex-1 md:ml-4 md:max-w-sm lg:max-w-md">
              <GlobalSearch />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E0F5] text-[#4B5563] transition-colors hover:bg-[#EDE7FF] hover:text-[#7C3AED] dark:border-[#2A263D] dark:text-[#BDB6D3] dark:hover:bg-[#241F35] dark:hover:text-[#D8B4FE]"
            >
              {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Open notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E0F5] text-[#4B5563] transition-colors hover:bg-[#EDE7FF] hover:text-[#7C3AED] dark:border-[#2A263D] dark:text-[#BDB6D3] dark:hover:bg-[#241F35] dark:hover:text-[#D8B4FE]"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[10px] font-semibold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 z-40 w-[320px] max-w-[calc(100vw-2rem)] rounded-xl border border-[#E5E0F5] bg-white shadow-xl dark:border-[#2A263D] dark:bg-[#16141F]">
                  <div className="flex items-center justify-between border-b border-[#E5E0F5] px-4 py-3 dark:border-[#2A263D]">
                    <span className="text-sm font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
                      Notifications ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#7C3AED] hover:text-[#6D28D9] dark:text-[#C4B5FD]"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-[#F0ECF9] overflow-y-auto dark:divide-[#242038]">
                    {data.notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-[#6B7280] dark:text-[#9E97B8]">
                        No notifications right now.
                      </p>
                    ) : (
                      data.notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (canAccess(n.targetRoute)) {
                              navigate(n.targetRoute);
                            }
                            setNotifOpen(false);
                          }}
                          className={`block w-full px-4 py-3 text-left transition-colors hover:bg-[#F8F7FC] dark:hover:bg-[#1E1B2B] ${
                            n.read ? 'opacity-70' : 'bg-[#F5F2FF]/60 dark:bg-[#201B33]/50'
                          }`}
                        >
                          <p className="text-sm font-medium text-[#1F2937] dark:text-[#F1EFFA]">
                            {n.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9E97B8]">
                            {n.description}
                          </p>
                          <p className="mt-1 text-[11px] text-[#8E86AB] tabular-nums">
                            {formatDateTime(n.timestamp)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex h-9 items-center gap-2.5 rounded-lg border border-[#E5E0F5] px-2 pr-3 text-left transition-colors hover:bg-[#EDE7FF]/60 dark:border-[#2A263D] dark:hover:bg-[#241F35]"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#7C3AED] text-[11px] font-semibold text-white shrink-0">
                  {currentUser?.avatarInitials}
                </div>
                <span className="hidden text-sm font-medium text-[#1F2937] sm:inline whitespace-nowrap dark:text-[#F1EFFA]">
                  {currentUser?.name.split(' ')[0]}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-11 z-40 w-60 rounded-xl border border-[#E5E0F5] bg-white p-2 shadow-xl dark:border-[#2A263D] dark:bg-[#16141F]">
                  <div className="border-b border-[#E5E0F5] px-3 py-2.5 dark:border-[#2A263D]">
                    <p className="truncate text-sm font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
                      {currentUser?.name}
                    </p>
                    <p className="truncate text-xs text-[#6B7280] dark:text-[#9E97B8]">
                      {currentUser?.email}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#7C3AED] dark:text-[#C4B5FD]">
                      Role: {currentUser?.role} · {currentUser?.branch}
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-0.5">
                    {canAccess('settings') && (
                      <button
                        type="button"
                        onClick={() => {
                          navigate('settings');
                          setProfileOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#374151] hover:bg-[#F8F7FC] dark:text-[#D1CBE3] dark:hover:bg-[#1E1B2B]"
                      >
                        <Settings className="h-4 w-4" />
                        Settings & Backup
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>

        {/* Quiet Footer */}
        <footer className="border-t border-[#E5E0F5] px-4 py-4 text-xs text-[#6B7280] sm:px-6 lg:px-8 dark:border-[#2A263D] dark:text-[#8E86AB] no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              PolicyPro · Data Alcott Systems · Educational Demonstration (Simulated Auth, Payments & Messaging)
            </span>
            <span className="font-mono">Task WD-LIC-002 · Student DAS-LIC-002</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
