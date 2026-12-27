import React, { Suspense } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import PageLoader from '../../components/common/PageLoader';
import BrandLogo from '../../components/common/BrandLogo';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8F6] text-[#26332D] selection:bg-[#EBF7F1] selection:text-[#159B65]">
      {/* Top Header */}
      <header className="bg-white/90 backdrop-blur-md border-b border-[#DDE7E2] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" aria-label="FitnessTracker home">
            <BrandLogo
              imageClassName="w-9 h-9 rounded-xl shadow-sm transition-transform group-hover:scale-105"
              subtitle="Wellness Platform"
            />
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#4A5B53] hover:text-[#159B65] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to website</span>
          </Link>
        </div>
      </header>

      {/* Main Auth Content Container */}
      <main className="flex-1 flex items-center justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-5xl">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#DDE7E2] bg-white py-4 text-center text-xs text-[#4A5B53]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} FitnessTracker Platform. All rights reserved.</span>
          <div className="flex items-center gap-4 text-[#4A5B53]">
            <Link to="/about" className="hover:text-[#159B65] transition-colors">About</Link>
            <Link to="/pricing" className="hover:text-[#159B65] transition-colors">Pricing</Link>
            <Link to="/contact" className="hover:text-[#159B65] transition-colors">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AuthLayout;
