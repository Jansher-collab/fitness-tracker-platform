import { useEffect, useState } from 'react';
import { apiClient } from './apiClient';

/** Public testimonial record authored through the admin CMS. */
export interface PublicTestimonial {
  id: string;
  quote: string;
  author: string;
  role?: string;
  focus?: string;
  tag?: string;
}

const TESTIMONIAL_CATEGORY = 'Testimonials';

interface RawContentRecord {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  metadata?: {
    body?: string;
    author?: string;
    role?: string;
    focus?: string;
    tag?: string;
    [key: string]: unknown;
  };
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

export const publicContentService = {
  async getPublishedTestimonials(): Promise<PublicTestimonial[]> {
    const res = await apiClient.get('/content', {
      params: { category: TESTIMONIAL_CATEGORY, status: 'published', limit: 50 },
    });
    const records = Array.isArray(res.data?.data) ? res.data.data : [];

    return records
      .map((record: RawContentRecord): PublicTestimonial => {
        const metadata = record?.metadata || {};
        return {
          id: String(record?._id || record?.id || ''),
          quote: text(record?.description) || text(metadata.body) || '',
          author: text(metadata.author) || text(record?.name) || text(record?.title) || '',
          role: text(record?.title) || text(metadata.role),
          focus: text(metadata.focus),
          tag: text(metadata.tag) || 'Community Perspective',
        };
      })
      .filter((item: PublicTestimonial) => item.id && item.quote && item.author);
  },
};

/** Live CMS-backed testimonials for public pages; no bundled sample stories. */
export function usePublishedTestimonials() {
  const [testimonials, setTestimonials] = useState<PublicTestimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    publicContentService
      .getPublishedTestimonials()
      .then((data) => { if (active) setTestimonials(data); })
      .catch(() => { if (active) setError('Community perspectives could not be loaded.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return { testimonials, loading, error };
}
