import React, { useState, useEffect, Suspense } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowRight, Mail, Phone, MapPin, Camera, AtSign } from 'lucide-react';
import { useSiteSettings } from '../../services/settingsService';
import PageLoader from '../../components/common/PageLoader';
import BrandLogo from '../../components/common/BrandLogo';

export const PublicLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);
  const location = useLocation();
  const { settings } = useSiteSettings();

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileMenuOpen && !legalModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        setLegalModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen, legalModal]);

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'About Us', path: '/about' },
    { label: 'Features', path: '/features' },
    { label: 'Tutorials', path: '/tutorials' },
    { label: 'Pricing', path: '/pricing' },
    { label: 'Contact Us', path: '/contact' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#26332D] selection:bg-[#EBF7F1] selection:text-[#159B65]">
      <a
        href="#public-main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[110] focus:rounded-lg focus:bg-[#159B65] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>
      {/* Main Navigation Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#DDE7E2] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <Link to="/" aria-label="FitnessTracker home">
            <BrandLogo
              className="flex items-center gap-2.5 group"
              imageClassName="w-10 h-10 rounded-xl shadow-sm transition-transform group-hover:scale-105"
              title={settings.platformName || 'FitnessTracker'}
              subtitle="Wellness Platform"
              titleClassName="text-xl font-bold tracking-tight text-[#26332D] leading-none"
              subtitleClassName="text-[10px] tracking-widest uppercase font-semibold text-[#159B65] mt-1"
            />
          </Link>

          {/* Desktop Navigation Links */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1 lg:gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive(link.path)
                    ? 'text-[#159B65] bg-[#EBF7F1] font-semibold'
                    : 'text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6]'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Desktop Auth CTAs */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-medium text-[#26332D] hover:text-[#159B65] transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white bg-[#159B65] hover:bg-[#118052] shadow-sm transition-all duration-200 hover:shadow-md"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-[#26332D] hover:bg-[#F4F8F6] focus:outline-none"
            aria-label="Toggle mobile menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            id="public-mobile-menu"
            aria-label="Mobile navigation"
            className="md:hidden border-b border-[#DDE7E2] bg-white px-4 pt-3 pb-6 space-y-2"
          >
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-lg text-base font-medium transition-colors ${
                  isActive(link.path)
                    ? 'text-[#159B65] bg-[#EBF7F1] font-semibold'
                    : 'text-[#4A5B53] hover:bg-[#F4F8F6]'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-4 border-t border-[#DDE7E2] flex flex-col gap-2.5">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 px-4 rounded-lg text-sm font-medium text-[#26332D] border border-[#DDE7E2] hover:bg-[#F4F8F6]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 px-4 rounded-lg text-sm font-medium text-white bg-[#159B65] hover:bg-[#118052]"
              >
                Get Started Free
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content Area */}
      <main id="public-main-content" className="flex-1 min-w-0">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>

      {/* Professional Wellness Footer */}
      <footer className="bg-[#F4F8F6] border-t border-[#DDE7E2] pt-16 pb-12 text-[#26332D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8 pb-12 border-b border-[#DDE7E2]">
            {/* Column 1: Brand & Philosophy */}
            <div className="lg:col-span-2 space-y-4">
              <Link to="/" aria-label="FitnessTracker home">
                <BrandLogo
                  className="flex items-center gap-2.5"
                  imageClassName="w-9 h-9 rounded-xl shadow-sm"
                  title={settings.platformName || 'FitnessTracker'}
                  showText
                  titleClassName="text-xl font-bold tracking-tight text-[#26332D]"
                />
              </Link>
              <p className="text-sm text-[#4A5B53] leading-relaxed max-w-sm">
                A modern, science-backed wellness platform engineered to harmonize daily workouts, caloric intake, restful recovery, and personal coaching without complex AI dependencies.
              </p>
              <div className="space-y-1.5 pt-2 text-xs text-[#4A5B53]">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#159B65] shrink-0" />
                  <span>{settings.officeAddress || 'San Francisco, California'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#159B65] shrink-0" />
                  <span>{settings.supportEmail || 'support@fitnesstracker.local'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#159B65] shrink-0" />
                  <span>{settings.contactPhone || '+1 (800) 555-0199'}</span>
                </div>
              </div>
            </div>

            {/* Column 2: Navigation Links */}
            <div className="space-y-3">
              <h3 className="text-xs uppercase tracking-wider font-bold text-[#26332D]">
                Explore
              </h3>
              <ul className="space-y-2 text-sm text-[#4A5B53]">
                <li>
                  <Link to="/" className="hover:text-[#159B65] transition-colors">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#159B65] transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-[#159B65] transition-colors">
                    Features
                  </Link>
                </li>
                <li>
                  <Link to="/tutorials" className="hover:text-[#159B65] transition-colors">
                    Video Tutorials
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-[#159B65] transition-colors">
                    Pricing Plans
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-[#159B65] transition-colors">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Wellness Pillars */}
            <div className="space-y-3">
              <h3 className="text-xs uppercase tracking-wider font-bold text-[#26332D]">
                Platform Pillars
              </h3>
              <ul className="space-y-2 text-sm text-[#4A5B53]">
                <li>
                  <Link to="/features" className="hover:text-[#159B65] transition-colors">
                    Workout Management
                  </Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-[#159B65] transition-colors">
                    Nutrition & Macros
                  </Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-[#159B65] transition-colors">
                    Health Calculators
                  </Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-[#159B65] transition-colors">
                    Circadian Sleep Tracking
                  </Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-[#159B65] transition-colors">
                    Certified Trainer Hub
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: System Governance & Access */}
            <div className="space-y-3">
              <h3 className="text-xs uppercase tracking-wider font-bold text-[#26332D]">
                Portals & Auth
              </h3>
              <ul className="space-y-2 text-sm text-[#4A5B53]">
                <li>
                  <Link to="/login" className="hover:text-[#159B65] transition-colors">
                    User Portal Login
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#159B65] transition-colors">
                    Create User Account
                  </Link>
                </li>
                <li>
                  <Link to="/trainer/login" className="hover:text-[#159B65] transition-colors">
                    Trainer Access
                  </Link>
                </li>
                <li>
                  <Link to="/admin/login" className="hover:text-[#159B65] transition-colors">
                    Admin Console Login
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#4A5B53] gap-4">
            <p>
              © {new Date().getFullYear()} {settings.platformName || 'Fitness Tracker'} & Management Platform.
            </p>
            <div className="flex items-center gap-5 flex-wrap justify-center">
              {settings.instagramUrl && (
                <a href={settings.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram" className="hover:text-[#159B65]">
                  <Camera className="w-4 h-4" />
                </a>
              )}
              {settings.twitterUrl && (
                <a href={settings.twitterUrl} target="_blank" rel="noreferrer" aria-label="X / Twitter" className="hover:text-[#159B65]">
                  <AtSign className="w-4 h-4" />
                </a>
              )}
              <button onClick={() => setLegalModal('privacy')} className="hover:text-[#159B65]">
                Privacy Guidelines
              </button>
              <button onClick={() => setLegalModal('terms')} className="hover:text-[#159B65]">
                Terms of Service
              </button>
            </div>
          </div>
        </div>
      </footer>

      {legalModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={() => setLegalModal(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-modal-title"
            className="bg-white border border-[#DDE7E2] rounded-2xl shadow-xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#DDE7E2] pb-3">
              <h2 id="legal-modal-title" className="text-sm font-bold text-[#26332D]">
                {legalModal === 'terms' ? 'Terms of Service' : 'Privacy Guidelines'}
              </h2>
              <button type="button" onClick={() => setLegalModal(null)} aria-label="Close legal document" className="p-1 rounded-lg text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs font-semibold text-[#159B65] mt-4">
              {legalModal === 'terms' ? settings.termsVersion : settings.privacyVersion}
            </p>
            <p className="text-xs text-[#4A5B53] leading-relaxed mt-2 whitespace-pre-wrap">
              {(legalModal === 'terms' ? settings.termsBody : settings.privacyBody) ||
                'The current policy document has not been published yet. Please contact support for a copy.'}
            </p>
            <div className="text-xs text-[#4A5B53] mt-4">
              Questions? {settings.supportEmail || 'support@fitnesstracker.local'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PublicLayout;
