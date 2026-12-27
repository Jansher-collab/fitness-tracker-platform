import React, { Suspense } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import PageLoader from '../../components/common/PageLoader';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import { usePanelLayout } from './usePanelLayout';
import {
  Activity,
  LayoutDashboard,
  Users,
  ShieldCheck,
  UserCheck,
  CreditCard,
  DollarSign,
  TrendingUp,
  BarChart3,
  Dumbbell,
  Utensils,
  Trophy,
  FileText,
  Video,
  Tag,
  Bell,
  ShieldAlert,
  Star,
  LifeBuoy,
  Lock,
  Globe,
  Database,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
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

export const AdminLayout: React.FC = () => {
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileOpen,
    setMobileOpen,
    isActive,
  } = usePanelLayout('admin');
  const navigate = useNavigate();
  const { user, clearAuth } = useAuthStore();

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore remote logout failures; the local session is cleared regardless.
    }
    clearAuth();
    navigate('/admin/login');
  };

  const navGroups: NavGroup[] = [
    {
      label: 'Platform Overview',
      items: [
        { label: 'Admin Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'Revenue Analytics', path: '/admin/revenue-analytics', icon: TrendingUp },
        { label: 'Platform Reports', path: '/admin/reports', icon: BarChart3 },
        { label: 'Activity Logs & Backups', path: '/admin/activity-logs-backup', icon: Database },
      ],
    },
    {
      label: 'Users & Trainers',
      items: [
        { label: 'User Directory', path: '/admin/users', icon: Users },
        { label: 'Trainer Management', path: '/admin/trainers', icon: ShieldCheck },
        { label: 'Trainer Accreditation', path: '/admin/trainer-approval', icon: UserCheck, badge: 'Queue' },
      ],
    },
    {
      label: 'Fitness Operations',
      items: [
        { label: 'Workout Repository', path: '/admin/workouts', icon: Dumbbell },
        { label: 'Exercise Library', path: '/admin/exercises', icon: Activity },
        { label: 'Nutrition & Food DB', path: '/admin/nutrition-food', icon: Utensils },
        { label: 'Challenges & Leagues', path: '/admin/challenges', icon: Trophy },
        { label: 'Fitness Articles & CMS', path: '/admin/content', icon: FileText },
        { label: 'Video Tutorials', path: '/admin/tutorials', icon: Video },
        { label: 'Website Content', path: '/admin/website-content', icon: Globe },
      ],
    },
    {
      label: 'Financial & Growth',
      items: [
        { label: 'Subscription Plans', path: '/admin/subscriptions', icon: CreditCard },
        { label: 'Transaction Ledger', path: '/admin/payments', icon: DollarSign },
        { label: 'Coupons & Referrals', path: '/admin/coupons-referrals', icon: Tag },
      ],
    },
    {
      label: 'Moderation & Support',
      items: [
        { label: 'Broadcast Center', path: '/admin/notifications', icon: Bell },
        { label: 'Community Moderation', path: '/admin/community-moderation', icon: ShieldAlert },
        { label: 'Reviews & Ratings', path: '/admin/reviews-ratings', icon: Star },
        { label: 'Support Helpdesk', path: '/admin/support-tickets', icon: LifeBuoy },
        { label: 'Roles & RBAC Governance', path: '/admin/roles-permissions', icon: Lock },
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

      {/* Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-[#DDE7E2] flex flex-col overflow-hidden transition-[width,transform] duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-72'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className={`h-20 flex items-center justify-between px-6 border-b border-[#DDE7E2] ${sidebarCollapsed ? 'lg:px-4' : ''}`}>
          <Link to="/" className="min-w-0" title="FitnessTracker admin home">
            <BrandLogo
              className="flex items-center gap-2.5"
              imageClassName="w-9 h-9 rounded-xl shadow-sm"
              subtitle="Admin Station"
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

        {/* Single Administrator Badge */}
        <div className={`p-3.5 mx-4 my-3 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl flex items-center gap-3 ${sidebarCollapsed ? 'lg:mx-3 lg:px-2 lg:justify-center' : ''}`}>
          <div className="w-10 h-10 rounded-full bg-[#26332D] text-white font-bold flex items-center justify-center text-sm shadow-sm shrink-0">
            <ShieldAlert className="w-5 h-5 text-[#159B65]" />
          </div>
          <div className={`flex-1 min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-bold text-[#26332D] truncate">
                {user?.fullName || 'System Administrator'}
              </p>
              <span className="w-1.5 h-1.5 rounded-full bg-[#159B65] shrink-0" />
            </div>
            <p className="text-[11px] text-[#4A5B53] truncate">{user?.email || 'admin@fitnesstracker.local'}</p>
          </div>
        </div>

        {/* Grouped Nav Items */}
        <nav aria-label="Admin panel navigation" className="flex-1 min-h-0 px-4 py-2 space-y-4 overflow-y-auto overscroll-contain custom-scrollbar">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className={`px-3 text-[10px] font-bold uppercase tracking-wider text-[#4A5B53]/70 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                {group.label}
              </p>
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
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                    } ${
                      active
                        ? 'bg-[#159B65] text-white shadow-sm'
                        : 'text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6]'
                    }`}
                  >
                    <div className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'lg:gap-0' : ''}`}>
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#4A5B53]'}`} />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider ${
                          sidebarCollapsed ? 'lg:hidden' : ''
                        } ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-[#EBF7F1] text-[#159B65] border border-[#159B65]/30'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sign Out Button */}
        <div className={`p-4 border-t border-[#DDE7E2] ${sidebarCollapsed ? 'lg:px-3' : ''}`}>
          <button
            onClick={handleLogout}
            title="Sign Out Administrator"
            className={`flex items-center gap-2.5 w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] transition-colors ${
              sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Sign Out Administrator</span>
          </button>
        </div>
      </aside>

      {/* Main Area */}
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
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs sm:text-sm font-bold text-[#26332D] truncate">
                Platform Governance &amp; Administration
              </span>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-[#EBF7F1] text-[#159B65] shrink-0">
                Single Root Authority
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-[11px] sm:text-xs font-semibold px-2.5 py-1 rounded-full bg-[#26332D] text-white flex items-center gap-1.5 shadow-sm whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#159B65] animate-pulse" />
              Root Authority
            </span>
          </div>
        </header>

        <main id="main-content" className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
