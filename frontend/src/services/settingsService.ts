import { useEffect, useState } from 'react';
import { apiClient } from './apiClient';

/** CMS-managed public site settings stored in MongoDB `system_settings.metadata`. */
export interface SiteSettings {
  platformName?: string;
  tagline?: string;
  heroHeadline?: string;
  heroSubheadline?: string;
  primaryCtaText?: string;
  supportEmail?: string;
  contactPhone?: string;
  officeAddress?: string;
  instagramUrl?: string;
  twitterUrl?: string;
  announcementEnabled?: boolean;
  announcementText?: string;
  announcementLink?: string;
  termsVersion?: string;
  privacyVersion?: string;
  termsBody?: string;
  privacyBody?: string;
  [key: string]: string | boolean | undefined;
}

const FALLBACK_SETTINGS: SiteSettings = {
  platformName: 'FitnessTracker',
  heroHeadline: 'Elevate Movement, Harmonize Nutrition, Master Your Vitality.',
  heroSubheadline: 'A clean, science-grounded platform engineered to track strength routines, calculate precise nutrition, monitor circadian recovery, and connect with certified trainers.',
  primaryCtaText: 'Begin Free Journey',
  supportEmail: 'support@fitnesstracker.local',
  contactPhone: '+1 (800) 555-0199',
  officeAddress: 'San Francisco, CA 94105',
  announcementEnabled: false,
  termsVersion: 'v1.0',
  privacyVersion: 'v1.0',
};

export const settingsService = {
  async getSiteSettings(): Promise<SiteSettings> {
    const res = await apiClient.get('/settings', { params: { limit: 10 } });
    const data = res.data?.data;
    const primary = Array.isArray(data) ? data[0] : data;
    return { ...FALLBACK_SETTINGS, ...((primary?.metadata as SiteSettings) || {}) };
  },
};

/** Live site settings for any public or portal component. */
export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings>(FALLBACK_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    settingsService.getSiteSettings()
      .then((data) => { if (active) setSettings(data); })
      .catch(() => { if (active) setError('Site content could not be synchronized. Displaying platform defaults.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return { settings, loading, error };
}
