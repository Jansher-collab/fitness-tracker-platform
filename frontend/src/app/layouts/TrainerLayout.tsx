import React, { useEffect, useRef, useState, Suspense } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import PageLoader from '../../components/common/PageLoader';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuthStore } from '../../store/authStore';
import { useNotificationStore } from '../../store/notificationStore';
import { authService } from '../../services/authService';
import { userService } from '../../services/userService';
import {
  formatNotificationTime,
  getNotificationDescription,
  isNotificationUnread,
  type NotificationRecord,
} from '../../utils/notificationMeta';
import { usePanelLayout } from './usePanelLayout';
import {
  LayoutDashboard,
  Users,
  Calendar,
  DollarSign,
  User,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Award,
  Dumbbell,
  Utensils,
  Video,
  TrendingUp,
  MessageSquare,
  Star,
  ShieldCheck,
  Settings,
  Bell,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

interface NavGroup {
  label: string;
  items: {
    label: string;
    path: string;
    icon: React.ElementType;
    badge?: string;
  }[];
}

export const TrainerLayout: React.FC = () => {
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileOpen,
    setMobileOpen,
    isActive,
  } = usePanelLayout('trainer');
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [liveNotifications, setLiveNotifications] = useState<NotificationRecord[]>([]);
  const navigate = useNavigate();
  const { user, clearAuth } = useAuthStore();
  const { notifications, addNotification, removeNotification } = useNotificationStore();
  const notifRef = useRef<HTMLDivElement>(null);

  const loadLiveNotifications = () => {
    userService.getNotifications({ limit: 20 })
      .then((data) => setLiveNotifications(Array.isArray(data) ? data : []))
      .catch(() => setLiveNotifications([]));
  };

  useEffect(() => {
    loadLiveNotifications();
  }, [user?.id]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const unreadCount = liveNotifications.filter(isNotificationUnread).length;

  const markAllNotificationsRead = async () => {
    const unread = liveNotifications.filter(isNotificationUnread);
    if (unread.length === 0) return;
    try {
      await Promise.all(unread.map((n) => userService.markNotificationRead(n._id)));
      loadLiveNotifications();
      addNotification({
        type: 'success',
        message: `${unread.length} notification${unread.length === 1 ? '' : 's'} marked as read.`,
      });
    } catch {
      addNotification({ type: 'error', message: 'Could not update notification status. Please try again.' });
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore remote logout failures; the local session is cleared regardless.
    }
    clearAuth();
    navigate('/trainer/login');
  };

  const navGroups: NavGroup[] = [
    {
      label: 'Main Station',
      items: [
        { label: 'Trainer Dashboard', path: '/trainer/dashboard', icon: LayoutDashboard },
        { label: 'Assigned Clients', path: '/trainer/clients', icon: Users },
      ],
    },
    {
      label: 'Coaching & Programs',
      items: [
        { label: 'Workout Plans', path: '/trainer/workout-plans', icon: Dumbbell },
        { label: 'Diet Plans', path: '/trainer/diet-plans', icon: Utensils },
        { label: 'Video Tutorials', path: '/trainer/tutorials', icon: Video },
        { label: 'Client Progress', path: '/trainer/client-progress', icon: TrendingUp },
      ],
    },
    {
      label: 'Client Engagement',
      items: [
        { label: 'Appointments', path: '/trainer/appointments', icon: Calendar },
        { label: 'Messages', path: '/trainer/messages', icon: MessageSquare },
        {
          label: 'Notifications',
          path: '/trainer/notifications',
          icon: Bell,
          badge: unreadCount > 0 ? String(unreadCount) : undefined,
        },
        { label: 'Reviews & Ratings', path: '/trainer/reviews', icon: Star },
      ],
    },
    {
      label: 'Business & Account',
      items: [
        { label: 'Earnings & Payouts', path: '/trainer/earnings', icon: DollarSign },
        { label: 'Trainer Profile', path: '/trainer/profile', icon: User },
        { label: 'Verification', path: '/trainer/verification', icon: ShieldCheck },
        { label: 'Settings', path: '/trainer/settings', icon: Settings },
      ],
    },
  ];

  return (
    <div className="min-h-screen flex bg-[#F4F8F6] text-[#26332D] selection:bg-[#EBF7F1] selection:text-[#159B65]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[110] focus:rounded-lg focus:bg-[#159B65] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>

      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-[#DDE7E2] flex flex-col overflow-hidden transition-[width,transform] duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-72'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className={`h-20 flex items-center justify-between px-6 border-b border-[#DDE7E2] ${sidebarCollapsed ? 'lg:px-4' : ''}`}>
          <Link to="/" className="min-w-0" title="FitnessTracker trainer home">
            <BrandLogo
              className="flex items-center gap-2.5"
              imageClassName="w-9 h-9 rounded-xl shadow-sm"
              subtitle="Trainer Portal"
              titleClassName="text-base font-bold tracking-tight text-[#26332D] leading-none"
              textClassName={`flex flex-col ${sidebarCollapsed ? 'lg:hidden' : ''}`}
            />
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#4A5B53] hover:bg-[#F4F8F6]"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Trainer Profile Card in Sidebar */}
        <div className={`p-3.5 mx-4 my-3 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl flex items-center gap-3 ${sidebarCollapsed ? 'lg:mx-3 lg:px-2 lg:justify-center' : ''}`}>
          <div className="w-10 h-10 rounded-full bg-[#159B65] text-white font-bold flex items-center justify-center text-sm shadow-sm shrink-0">
            {user?.fullName?.charAt(0) || user?.name?.charAt(0) || 'T'}
          </div>
          <div className={`flex-1 min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
            <div className="flex items-center gap-1">
              <p className="text-xs font-semibold text-[#26332D] truncate">
                {user?.fullName || user?.name || 'Trainer'}
              </p>
              <Award className="w-3.5 h-3.5 text-[#159B65] shrink-0" />
            </div>
            <p className="text-[11px] text-[#4A5B53] truncate">{user?.email}</p>
          </div>
        </div>

        {/* Nav groups */}
        <nav aria-label="Trainer panel navigation" className="flex-1 min-h-0 px-3 py-2 space-y-4 overflow-y-auto overscroll-contain custom-scrollbar">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className={`px-3 text-[10px] font-bold uppercase tracking-wider text-[#4A5B53] mb-1.5 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                        sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                      } ${
                        active
                          ? 'bg-[#159B65] text-white shadow-sm'
                          : 'text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6]'
                      }`}
                    >
                      <div className={`flex items-center gap-2.5 ${sidebarCollapsed ? 'lg:gap-0' : ''}`}>
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#4A5B53]'}`} />
                        <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{item.label}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                            sidebarCollapsed ? 'lg:hidden' : ''
                          } ${
                            active ? 'bg-white/20 text-white' : 'bg-[#EBF7F1] text-[#159B65]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className={`p-3 border-t border-[#DDE7E2] ${sidebarCollapsed ? 'lg:px-2' : ''}`}>
          <button
            onClick={handleLogout}
            title="Sign Out"
            className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-medium text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] transition-colors ${
              sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#DDE7E2] px-4 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#4A5B53] hover:bg-[#F4F8F6] shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
              className="hidden lg:inline-flex p-2 rounded-lg text-[#4A5B53] hover:text-[#159B65] hover:bg-[#F4F8F6] shrink-0"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!sidebarCollapsed}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
            </button>
            <div className="min-w-0">
              <span className="text-xs sm:text-sm font-semibold text-[#26332D] truncate block">
                Certified Trainer Station
              </span>
              <p className="text-[11px] text-[#4A5B53] hidden sm:block truncate">
                Manage clients, assign custom routines & track athletic progress
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="text-[11px] sm:text-xs font-semibold px-2.5 py-1 rounded-full bg-[#EBF7F1] text-[#159B65] flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#159B65]" />
              {user?.trainerStatus === 'pending' ? 'Pending Review' : 'Verified Trainer'}
            </span>

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                className="p-2 rounded-xl text-[#4A5B53] hover:text-[#159B65] hover:bg-[#F4F8F6] transition-colors relative"
                aria-label="Notifications"
                aria-expanded={notifDropdownOpen}
                aria-haspopup="true"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-[#159B65] ring-2 ring-white absolute top-1 right-1" />
                )}
              </button>

              {notifDropdownOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 max-w-sm bg-white rounded-2xl shadow-xl border border-[#DDE7E2] z-50 py-3 overflow-hidden">
                  <div className="px-4 pb-2 border-b border-[#DDE7E2] flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-[#26332D]">Notifications</h4>
                      <p className="text-[10px] text-[#4A5B53]">
                        {unreadCount > 0
                          ? `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'}`
                          : 'All caught up'}
                      </p>
                    </div>
                    <Link
                      to="/trainer/notifications"
                      onClick={() => setNotifDropdownOpen(false)}
                      className="text-[11px] font-semibold text-[#159B65] hover:underline"
                    >
                      View All
                    </Link>
                  </div>

                  <div className="divide-y divide-[#DDE7E2] max-h-72 overflow-y-auto">
                    {liveNotifications.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <Bell className="w-6 h-6 text-[#4A5B53] mx-auto mb-2" />
                        <p className="text-xs font-semibold text-[#26332D]">No notifications yet</p>
                        <p className="text-[11px] text-[#4A5B53] mt-1">
                          Platform broadcasts and account alerts will appear here.
                        </p>
                      </div>
                    ) : (
                      liveNotifications.map((n) => {
                        const unread = isNotificationUnread(n);
                        return (
                          <button
                            type="button"
                            key={n._id}
                            className={`w-full text-left p-3 text-xs hover:bg-[#F4F8F6] transition-colors cursor-pointer ${
                              unread ? 'bg-[#EBF7F1]' : ''
                            }`}
                            onClick={() => {
                              setNotifDropdownOpen(false);
                              navigate('/trainer/notifications');
                            }}
                          >
                            <div className="flex items-center justify-between mb-1 gap-2">
                              <span className="font-bold text-[#26332D] flex items-center gap-1.5 truncate">
                                {unread && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#159B65] shrink-0" />
                                )}
                                <span className="truncate">{n.title || n.name || 'Notification'}</span>
                              </span>
                              <span className="text-[10px] text-[#4A5B53] shrink-0">
                                {formatNotificationTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#4A5B53] leading-relaxed line-clamp-2">
                              {getNotificationDescription(n)}
                            </p>
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="pt-2 px-4 border-t border-[#DDE7E2] text-center">
                    <button
                      onClick={() => {
                        setNotifDropdownOpen(false);
                        void markAllNotificationsRead();
                      }}
                      disabled={unreadCount === 0}
                      className="text-[11px] font-medium text-[#4A5B53] hover:text-[#159B65] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Mark all as read
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {notifications.length > 0 && (
        <div role="status" aria-live="polite" className="fixed top-5 inset-x-4 sm:inset-x-auto sm:right-5 z-[100] flex flex-col gap-2 max-w-sm sm:w-full">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-3.5 rounded-xl border shadow-lg flex items-start justify-between gap-2.5 ${
                n.type === 'error'
                  ? 'bg-[#F4F8F6] border-[#DDE7E2] text-[#26332D]'
                  : 'bg-[#EBF7F1] border-[#159B65]/30 text-[#26332D]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {n.type === 'error' ? (
                  <XCircle className="w-4 h-4 text-[#26332D] shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-[#159B65] shrink-0" />
                )}
                <p className="text-xs font-semibold leading-relaxed">{n.message}</p>
              </div>
              <button
                type="button"
                onClick={() => removeNotification(n.id)}
                className="text-[#26332D] hover:text-[#159B65] p-0.5 shrink-0"
                aria-label="Dismiss toast"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TrainerLayout;
