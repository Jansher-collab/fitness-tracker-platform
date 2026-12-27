import React, { useState, useEffect } from 'react';
import { adminService } from '../../../services/adminService';
import {
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Mail,
  Megaphone,
  Shield,
  Sparkles,
} from 'lucide-react';

export const WebsiteContentManagementPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'landing' | 'contact' | 'announcement' | 'legal'>('landing');

  // Settings State
  const [settingId, setSettingId] = useState<string | null>(null);
  const [settings, setSettings] = useState({
    platformName: 'FitnessTracker Pro',
    tagline: 'Empower Your Performance & Physique',
    heroHeadline: 'Transform Your Body With Precision Data & Elite Coaching',
    heroSubheadline: 'Science-backed workout protocols, biometric meal tracking, and accredited coaching in one unified platform.',
    primaryCtaText: 'Start Your Free Trial',
    supportEmail: 'support@fitnesstracker.local',
    contactPhone: '+1 (800) 555-FITNESS',
    officeAddress: '100 Innovation Boulevard, Suite 400, San Francisco, CA',
    instagramUrl: 'https://instagram.com/fitnesstracker',
    twitterUrl: 'https://x.com/fitnesstracker',
    announcementEnabled: true,
    announcementText: 'New training protocols and dynamic heart-rate tracking are now live.',
    announcementLink: '/pricing',
    termsVersion: 'v2.4.0 (Updated Q4 2026)',
    privacyVersion: 'v2.1.2 (GDPR & CCPA Compliant)',
    termsBody: '',
    privacyBody: '',
  });

  const loadSettings = () => {
    return adminService
      .getSettings()
      .then((data) => {
        if (data && data.length > 0) {
          const primary = data[0];
          setSettingId(primary._id || primary.id);
          if (primary.metadata) {
            setSettings((prev) => ({ ...prev, ...primary.metadata }));
          }
        } else {
          setSettingId(null);
        }
      })
      .catch(() => setToast({ type: 'error', message: 'Failed to load live website settings from the database.' }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { name: 'Platform Website Content', metadata: settings };
      if (settingId) {
        await adminService.updateSettings(settingId, payload);
      } else {
        const created = await adminService.createSettings(payload);
        setSettingId(created?._id || created?.id || null);
      }
      await loadSettings();
      setToast({ type: 'success', message: 'Platform website settings saved and synchronized.' });
    } catch {
      setToast({ type: 'error', message: 'Failed to update website content.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/30'
              : 'bg-[#EBF7F1] text-[#26332D] border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button onClick={() => setToast(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Website Content & CMS Configuration</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Control public landing page copy, platform support coordinates, announcement banners and brand copy.
          </p>
        </div>
        <button
          onClick={loadSettings}
          className="p-2.5 rounded-xl border border-[#DDE7E2] bg-white hover:bg-[#F4F8F6] text-[#4A5B53] transition shadow-sm w-fit"
          title="Reload settings"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-[#DDE7E2] gap-2 overflow-x-auto">
        {[
          { id: 'landing', label: 'Landing Page & Hero', icon: Sparkles },
          { id: 'contact', label: 'Contact & Socials', icon: Mail },
          { id: 'announcement', label: 'Announcement Banner', icon: Megaphone },
          { id: 'legal', label: 'Legal & Compliance', icon: Shield },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'landing' | 'contact' | 'announcement' | 'legal')}
              className={`flex items-center gap-2 py-3 px-4 border-b-2 font-semibold text-xs whitespace-nowrap transition ${
                activeTab === tab.id
                  ? 'border-[#159B65] text-[#159B65]'
                  : 'border-transparent text-[#4A5B53] hover:text-[#26332D]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Settings Form */}
      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm p-6 space-y-6">
        {/* Tab 1: Landing Page */}
        {activeTab === 'landing' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Platform Brand Name</label>
                <input
                  type="text"
                  value={settings.platformName}
                  onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Hero Tagline</label>
                <input
                  type="text"
                  value={settings.tagline}
                  onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-[#26332D] block mb-1">Landing Page Hero Headline</label>
              <input
                type="text"
                value={settings.heroHeadline}
                onChange={(e) => setSettings({ ...settings, heroHeadline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none text-sm font-semibold"
              />
            </div>

            <div>
              <label className="font-bold text-[#26332D] block mb-1">Hero Subheadline</label>
              <textarea
                rows={3}
                value={settings.heroSubheadline}
                onChange={(e) => setSettings({ ...settings, heroSubheadline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none leading-relaxed"
              />
            </div>

            <div className="w-full md:w-1/2">
              <label className="font-bold text-[#26332D] block mb-1">Primary Call-to-Action Button Text</label>
              <input
                type="text"
                value={settings.primaryCtaText}
                onChange={(e) => setSettings({ ...settings, primaryCtaText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              />
            </div>
          </div>
        )}

        {/* Tab 2: Contact & Socials */}
        {activeTab === 'contact' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Support Email</label>
                <input
                  type="email"
                  value={settings.supportEmail}
                  onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Support Phone</label>
                <input
                  type="text"
                  value={settings.contactPhone}
                  onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-[#26332D] block mb-1">Headquarters Address</label>
              <input
                type="text"
                value={settings.officeAddress}
                onChange={(e) => setSettings({ ...settings, officeAddress: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Instagram URL</label>
                <input
                  type="url"
                  value={settings.instagramUrl}
                  onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Twitter / X URL</label>
                <input
                  type="url"
                  value={settings.twitterUrl}
                  onChange={(e) => setSettings({ ...settings, twitterUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Announcement Banner */}
        {activeTab === 'announcement' && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3 p-3 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2]">
              <input
                type="checkbox"
                id="bannerEnabled"
                checked={settings.announcementEnabled}
                onChange={(e) => setSettings({ ...settings, announcementEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#159B65] rounded"
              />
              <label htmlFor="bannerEnabled" className="font-bold text-[#26332D] cursor-pointer">
                Display Global Announcement Banner at top of platform pages
              </label>
            </div>

            <div>
              <label className="font-bold text-[#26332D] block mb-1">Banner Announcement Text</label>
              <input
                type="text"
                value={settings.announcementText}
                onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-[#26332D] block mb-1">Destination Target Link</label>
              <input
                type="text"
                placeholder="/pricing or /features"
                value={settings.announcementLink}
                onChange={(e) => setSettings({ ...settings, announcementLink: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              />
            </div>

            {/* Live Preview */}
            <div className="pt-2">
              <span className="font-bold text-[#4A5B53] block mb-1 text-[11px] uppercase tracking-wider">
                Live Announcement Banner Preview:
              </span>
              <div className="p-3 bg-[#159B65] text-white rounded-xl flex items-center justify-between text-xs font-medium shadow-sm">
                <span>{settings.announcementText}</span>
                <span className="underline text-white font-semibold cursor-pointer">Learn More →</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Legal & Compliance */}
        {activeTab === 'legal' && (
          <div className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-[#26332D] block mb-1">Terms of Service Version & Date</label>
              <input
                type="text"
                value={settings.termsVersion}
                onChange={(e) => setSettings({ ...settings, termsVersion: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-[#26332D] block mb-1">Privacy Policy Version & Compliance</label>
              <input
                type="text"
                value={settings.privacyVersion}
                onChange={(e) => setSettings({ ...settings, privacyVersion: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-[#26332D] block mb-1">Terms of Service Document</label>
              <textarea
                rows={5}
                value={settings.termsBody}
                onChange={(e) => setSettings({ ...settings, termsBody: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none leading-relaxed"
              />
            </div>

            <div>
              <label className="font-bold text-[#26332D] block mb-1">Privacy Policy Document</label>
              <textarea
                rows={5}
                value={settings.privacyBody}
                onChange={(e) => setSettings({ ...settings, privacyBody: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none leading-relaxed"
              />
            </div>

            <div className="p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center gap-3">
              <Shield className="w-5 h-5 text-[#159B65] shrink-0" />
              <p className="text-[11px] text-[#4A5B53] leading-relaxed">
                Platform legal policies enforce mandatory consent logging at registration. Any major policy updates require incrementing the version string.
              </p>
            </div>
          </div>
        )}

        {/* Form Submit Button */}
        <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition shadow-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Configurations...' : 'Save Website Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default WebsiteContentManagementPage;
