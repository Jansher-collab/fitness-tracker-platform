import React, { useState, useEffect, useRef, Suspense } from 'react';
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
  Dumbbell,
  BookOpen,
  Video,
  CalendarDays,
  Timer,
  Utensils,
  Database,
  Droplets,
  CalendarCheck,
  Calculator,
  Moon,
  TrendingUp,
  Image as ImageIcon,
  Target,
  BarChart3,
  PieChart,
  FileText,
  Users,
  MessageSquare,
  Trophy,
  Award,
  Bell,
  Search,
  CreditCard,
  UserCheck,
  HelpCircle,
  User,
  Shield,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCircle2,
  AlertCircle,
  Info,
  XCircle,
} from 'lucide-react';

interface NavGroup {
  name: string;
  items: {
    label: string;
    path: string;
    icon: React.ElementType;
    badge?: string;
  }[];
}

export const UserLayout: React.FC = () => {
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileOpen,
    setMobileOpen,
    isActive,
  } = usePanelLayout('user');
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const navigate = useNavigate();
  const { user, clearAuth } = useAuthStore();
  const { notifications, removeNotification, addNotification } = useNotificationStore();
  const [liveNotifications, setLiveNotifications] = useState<NotificationRecord[]>([]);

  const loadLiveNotifications = () => {
    userService.getNotifications({ limit: 20 })
      .then((data) => setLiveNotifications(Array.isArray(data) ? data : []))
      .catch(() => setLiveNotifications([]));
  };

  useEffect(() => {
    loadLiveNotifications();
  }, [user?.id]);

  const unreadCount = liveNotifications.filter(isNotificationUnread).length;

  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileDropdownOpen(false);
        setNotifDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Proceed with local logout
    }
    clearAuth();
    navigate('/login');
  };

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupName]: !prev[groupName],
    }));
  };

  const navGroups: NavGroup[] = [
    {
      name: 'Dashboard & Account',
      items: [
        { label: 'User Dashboard', path: '/user/dashboard', icon: LayoutDashboard },
        { label: 'My Profile', path: '/user/profile', icon: User },
        { label: 'Account Security', path: '/user/security', icon: Shield },
        { label: 'Settings & Preferences', path: '/user/settings', icon: Settings },
      ],
    },
    {
      name: 'Workout Management',
      items: [
        { label: 'Workout Management', path: '/user/workouts', icon: Dumbbell },
        { label: 'Exercise Library', path: '/user/exercises', icon: BookOpen },
        { label: 'Fitness Tutorials', path: '/user/tutorials', icon: Video },
        { label: 'Workout Plans', path: '/user/workout-plans', icon: CalendarCheck },
        { label: 'Workout Calendar', path: '/user/workout-calendar', icon: CalendarDays },
        { label: 'Active Workout & Timer', path: '/user/active-timer', icon: Timer, badge: 'Live' },
      ],
    },
    {
      name: 'Nutrition & Health',
      items: [
        { label: 'Nutrition Tracking', path: '/user/nutrition', icon: Utensils },
        { label: 'Food Database', path: '/user/food-database', icon: Database },
        { label: 'Meal Planner', path: '/user/meal-planner', icon: CalendarCheck },
        { label: 'Water Intake Tracker', path: '/user/water-tracker', icon: Droplets },
        { label: 'Health Calculators', path: '/user/health-calculators', icon: Calculator },
        { label: 'Sleep Tracker', path: '/user/sleep-tracker', icon: Moon },
      ],
    },
    {
      name: 'Progress & Analytics',
      items: [
        { label: 'Progress Tracking', path: '/user/progress', icon: TrendingUp },
        { label: 'Body Transformation', path: '/user/body-transformation', icon: ImageIcon },
        { label: 'Fitness Goals', path: '/user/fitness-goals', icon: Target },
        { label: 'Workout Analytics', path: '/user/workout-analytics', icon: BarChart3 },
        { label: 'Nutrition Analytics', path: '/user/nutrition-analytics', icon: PieChart },
        { label: 'Fitness Reports', path: '/user/fitness-reports', icon: FileText, badge: 'PDF' },
      ],
    },
    {
      name: 'Community & Social',
      items: [
        { label: 'Fitness Community', path: '/user/community', icon: Users },
        { label: 'Activity Feed & Discussions', path: '/user/discussions', icon: MessageSquare },
        { label: 'Challenges & Leaderboard', path: '/user/challenges', icon: Trophy },
        { label: 'Achievements & Badges', path: '/user/achievements', icon: Award },
      ],
    },
    {
      name: 'Services & Support',
      items: [
        { label: 'Notifications Center', path: '/user/notifications', icon: Bell, badge: unreadCount > 0 ? String(unreadCount) : undefined },
        { label: 'Global Search', path: '/user/search', icon: Search },
        { label: 'Membership & Billing', path: '/user/billing', icon: CreditCard },
        { label: 'Trainer Booking', path: '/user/trainer-booking', icon: UserCheck },
        { label: 'Messages & Support', path: '/user/messages-support', icon: HelpCircle },
      ],
    },
  ];

  const markAllNotificationsRead = async () => {
    const unread = liveNotifications.filter(isNotificationUnread);
    if (unread.length === 0) return;
    try {
      await Promise.all(unread.map((n) => userService.markNotificationRead(n._id)));
      loadLiveNotifications();
      addNotification({ type: 'success', message: `${unread.length} notification${unread.length === 1 ? '' : 's'} marked as read.` });
    } catch {
      addNotification({ type: 'error', message: 'Could not update notification status. Please try again.' });
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F4F8F6] text-[#26332D] selection:bg-[#EBF7F1] selection:text-[#159B65]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[110] focus:rounded-lg focus:bg-[#159B65] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-[#DDE7E2] flex flex-col overflow-hidden shadow-lg transition-[width,transform] duration-200 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-none ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-72'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Brand Header */}
        <div className={`h-20 flex items-center justify-between px-6 border-b border-[#DDE7E2] ${sidebarCollapsed ? 'lg:px-4' : ''}`}>
          <Link to="/user/dashboard" className="min-w-0" title="FitnessTracker dashboard">
            <BrandLogo
              className="flex items-center gap-3"
              imageClassName="w-10 h-10 rounded-xl shadow-md shadow-[#159B65]/20"
              subtitle="Personal Wellness Portal"
              titleClassName="text-base font-extrabold tracking-tight text-[#26332D] leading-none"
              textClassName={`flex flex-col min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}
              subtitleClassName="text-[10px] tracking-wider uppercase font-semibold text-[#159B65] mt-1"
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

        {/* User Card */}
        <div className={`p-4 mx-4 my-3 bg-[#F4F8F6] border border-[#DDE7E2] rounded-2xl flex items-center gap-3 ${sidebarCollapsed ? 'lg:mx-3 lg:px-1 lg:justify-center' : ''}`}>
          <div className="w-11 h-11 rounded-full bg-[#159B65] text-white font-bold flex items-center justify-center text-base shadow-sm ring-2 ring-white shrink-0">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.fullName || 'User'} className="w-full h-full rounded-full object-cover" />
            ) : (
              user?.fullName?.charAt(0) || user?.email?.charAt(0).toUpperCase() || 'M'
            )}
          </div>
          <div className={`flex-1 min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-bold text-[#26332D] truncate">
                {user?.fullName || user?.name || 'Member'}
              </p>
              <span className="w-2 h-2 rounded-full bg-[#159B65]" />
            </div>
            <p className="text-[11px] text-[#4A5B53] truncate">{user?.email || ''}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                Member
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Groups */}
        <nav aria-label="User panel navigation" className="flex-1 min-h-0 px-3 py-2 space-y-4 overflow-y-auto overscroll-contain custom-scrollbar">
          {navGroups.map((group) => {
            const isCollapsed = collapsedGroups[group.name];
            return (
              <div key={group.name} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.name)}
                  title={sidebarCollapsed ? group.name : undefined}
                  className={`w-full flex items-center justify-between px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#4A5B53] hover:text-[#26332D] transition-colors ${
                    sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                  }`}
                >
                  <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{group.name}</span>
                  <span className={sidebarCollapsed ? 'lg:hidden' : ''}>
                    {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="space-y-0.5 pt-0.5">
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
                              ? 'bg-[#159B65] text-white shadow-sm font-semibold'
                              : 'text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6]'
                          }`}
                        >
                          <div className={`flex items-center gap-2.5 truncate ${sidebarCollapsed ? 'lg:gap-0' : ''}`}>
                            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#4A5B53]'}`} />
                            <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
                          </div>
                          {item.badge && (
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                                sidebarCollapsed ? 'lg:hidden' : ''
                              } ${
                                active
                                  ? 'bg-white/20 text-white'
                                  : 'bg-[#EBF7F1] text-[#159B65] border border-[#159B65]/20'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Sign Out */}
        <div className={`p-4 border-t border-[#DDE7E2] bg-white ${sidebarCollapsed ? 'lg:px-3' : ''}`}>
          <button
            onClick={handleLogout}
            title="Sign Out"
            className={`flex items-center gap-2.5 w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] transition-colors ${
              sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-[#DDE7E2] px-4 sm:px-6 flex items-center justify-between shrink-0 sticky top-0 z-30 shadow-xs">
          {/* Left: Mobile hamburger & breadcrumb / search */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-[#4A5B53] hover:bg-[#F4F8F6] focus:outline-none"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
              className="hidden lg:inline-flex p-2 rounded-xl text-[#4A5B53] hover:text-[#159B65] hover:bg-[#F4F8F6] focus:outline-none"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!sidebarCollapsed}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
            </button>

            {/* Quick Search Trigger */}
            <Link
              to="/user/search"
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs text-[#4A5B53] hover:text-[#26332D] hover:border-[#159B65]/40 transition-all w-60 md:w-72"
            >
              <Search className="w-3.5 h-3.5 text-[#4A5B53]" />
              <span className="truncate">Search exercises, meals, trainers...</span>
              <kbd className="ml-auto text-[10px] bg-white border border-[#DDE7E2] px-1.5 py-0.5 rounded text-[#4A5B53]">
                Ctrl K
              </kbd>
            </Link>
          </div>

          {/* Right: Quick metric, Notifications, Profile Dropdown */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="h-5 w-px bg-[#DDE7E2] hidden sm:block" />

            {/* Notifications Menu */}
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

              {/* Notification Popover Dropdown */}
              {notifDropdownOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 max-w-sm bg-white rounded-2xl shadow-xl border border-[#DDE7E2] z-50 py-3 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-4 pb-2 border-b border-[#DDE7E2] flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-[#26332D]">Notifications</h4>
                      <p className="text-[10px] text-[#4A5B53]">
                        {unreadCount > 0 ? `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'}` : 'All caught up'}
                      </p>
                    </div>
                    <Link
                      to="/user/notifications"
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
                          Broadcasts and account alerts will appear here.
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
                              navigate('/user/notifications');
                            }}
                          >
                            <div className="flex items-center justify-between mb-1 gap-2">
                              <span className="font-bold text-[#26332D] flex items-center gap-1.5 truncate">
                                {unread && <span className="w-1.5 h-1.5 rounded-full bg-[#159B65] shrink-0" />}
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

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-[#F4F8F6] transition-colors"
                aria-label="User profile menu"
                aria-expanded={profileDropdownOpen}
                aria-haspopup="menu"
              >
                <div className="w-8 h-8 rounded-full bg-[#159B65] text-white text-xs font-bold flex items-center justify-center ring-2 ring-white shadow-xs">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="User" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    user?.fullName?.charAt(0) || user?.email?.charAt(0).toUpperCase() || 'M'
                  )}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-bold text-[#26332D] leading-tight">
                    {user?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'Member'}
                  </span>
                  <span className="text-[10px] text-[#159B65] font-semibold">User</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#4A5B53] hidden sm:block" />
              </button>

              {/* Profile Menu Popover */}
              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-[#DDE7E2] z-50 py-2 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-4 py-2 border-b border-[#DDE7E2]">
                    <p className="text-xs font-bold text-[#26332D] truncate">
                      {user?.fullName || user?.name || 'Member'}
                    </p>
                    <p className="text-[10px] text-[#4A5B53] truncate">{user?.email || ''}</p>
                    <span className="inline-block mt-1 text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                      Active Member
                    </span>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/user/profile"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
                    >
                      <User className="w-4 h-4 text-[#4A5B53]" />
                      <span>My Profile</span>
                    </Link>
                    <Link
                      to="/user/security"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
                    >
                      <Shield className="w-4 h-4 text-[#4A5B53]" />
                      <span>Account Security</span>
                    </Link>
                    <Link
                      to="/user/settings"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
                    >
                      <Settings className="w-4 h-4 text-[#4A5B53]" />
                      <span>Settings & Preferences</span>
                    </Link>
                    <Link
                      to="/user/billing"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
                    >
                      <CreditCard className="w-4 h-4 text-[#4A5B53]" />
                      <span>Membership & Billing</span>
                    </Link>
                  </div>

                  <div className="pt-1 border-t border-[#DDE7E2]">
                    <button
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-[#26332D] hover:bg-[#EBF7F1] transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Body */}
        <main id="main-content" className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Floating Global Toaster for Notification Feedback */}
      {notifications.length > 0 && (
        <div role="status" aria-live="polite" className="fixed top-5 inset-x-4 sm:inset-x-auto sm:right-5 z-[100] flex flex-col gap-2 max-w-sm sm:w-full">
          {notifications.map((n) => {
            const icons = {
              success: <CheckCircle2 className="w-4 h-4 text-[#159B65] shrink-0" />,
              error: <XCircle className="w-4 h-4 text-[#26332D] shrink-0" />,
              warning: <AlertCircle className="w-4 h-4 text-[#159B65] shrink-0" />,
              info: <Info className="w-4 h-4 text-[#159B65] shrink-0" />,
            };
            const bgs = {
              success: 'bg-[#EBF7F1] border-[#DDE7E2] text-[#159B65]',
              error: 'bg-[#EBF7F1] border-[#DDE7E2] text-[#26332D]',
              warning: 'bg-[#EBF7F1] border-[#DDE7E2] text-[#159B65]',
              info: 'bg-[#EBF7F1] border-[#DDE7E2] text-[#159B65]',
            };
            return (
              <div
                key={n.id}
                className={`p-3.5 rounded-xl border shadow-lg flex items-start justify-between gap-3 animate-in slide-in-from-top-2 ${
                  bgs[n.type]
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {icons[n.type]}
                  <p className="text-xs font-semibold leading-relaxed">{n.message}</p>
                </div>
                <button
                  onClick={() => removeNotification(n.id)}
                  className="text-[#26332D] hover:text-[#26332D] p-0.5"
                  aria-label="Dismiss toast"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UserLayout;
