import React from 'react';
import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { UserRole } from '../../types/auth.types';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const { isAuthenticated, user, isLoading } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-[#159B65] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-[#4A5B53]">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    // Choose appropriate login route
    let loginTarget = '/login';
    if (allowedRoles?.length === 1 && allowedRoles[0] === 'admin') {
      loginTarget = '/admin/login';
    } else if (allowedRoles?.length === 1 && allowedRoles[0] === 'trainer') {
      loginTarget = '/trainer/login';
    }
    return <Navigate to={loginTarget} state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Role mismatch - unauthorized view styled in Premium Light Wellness theme
    return (
      <div className="min-h-screen bg-[#F4F8F6] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#DDE7E2] p-8 text-center shadow-sm">
          <div className="w-14 h-14 bg-[#EBF7F1] text-[#159B65] rounded-2xl flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-[#26332D] mb-2">Access Restricted</h1>
          <p className="text-sm text-[#4A5B53] leading-relaxed mb-6">
            Your current account role (<strong className="text-[#26332D] capitalize">{user.role}</strong>) does not have authorization to view this area.
          </p>
          <div className="space-y-3">
            <Link
              to={
                user.role === 'admin'
                  ? '/admin/dashboard'
                  : user.role === 'trainer'
                  ? '/trainer/dashboard'
                  : '/user/dashboard'
              }
              className="inline-flex items-center justify-center gap-2 w-full px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#159B65] hover:bg-[#118052] shadow-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to My Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (
    user.role === 'trainer' &&
    allowedRoles?.includes('trainer') &&
    user.trainerStatus !== 'approved' &&
    location.pathname !== '/trainer/verification'
  ) {
    const isRejected = user.trainerStatus === 'rejected';
    return (
      <div className="min-h-screen bg-[#F4F8F6] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#DDE7E2] p-8 text-center shadow-sm">
          <div className="w-14 h-14 bg-[#EBF7F1] text-[#159B65] rounded-2xl flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-[#26332D] mb-2">
            {isRejected ? 'Trainer Accreditation Rejected' : 'Trainer Accreditation Pending'}
          </h1>
          <p className="text-sm text-[#4A5B53] leading-relaxed mb-6">
            {isRejected
              ? 'Your trainer application was rejected or accreditation was revoked. Approved Trainer Portal features are disabled until an administrator approves your credentials.'
              : 'Your trainer application is awaiting administrator accreditation approval. Full Trainer Portal tools unlock once approved.'}
          </p>
          <div className="space-y-3">
            <Link
              to="/trainer/verification"
              className="inline-flex items-center justify-center gap-2 w-full px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#159B65] hover:bg-[#118052] shadow-sm transition-colors"
            >
              View Verification Status
            </Link>
            <Link
              to="/trainer/login"
              className="inline-flex items-center justify-center gap-2 w-full px-5 py-2.5 rounded-xl text-sm font-semibold text-[#26332D] bg-[#F4F8F6] border border-[#DDE7E2] hover:bg-[#EBF7F1] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Trainer Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
};

export default ProtectedRoute;
