import { z } from 'zod';

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

/** Extracts an 11-character YouTube video ID from a link, embed URL or raw ID. */
export function extractYouTubeVideoId(raw: string): string | null {
  const value = String(raw || '').trim();
  if (!value || value.length > 500) return null;

  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null;

  let candidate: string | null = null;
  if (url.hostname.toLowerCase().endsWith('youtu.be')) {
    candidate = url.pathname.split('/').filter(Boolean)[0] || null;
  } else {
    const segments = url.pathname.split('/').filter(Boolean);
    if (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live') {
      candidate = segments[1] || null;
    } else if (segments[0] === 'watch') {
      candidate = url.searchParams.get('v');
    } else {
      candidate = url.searchParams.get('v');
    }
  }

  candidate = (candidate || '').split('?')[0].split('&')[0];
  return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
}

const videoUrlSchema = z
  .string()
  .trim()
  .min(1, 'A YouTube link or video ID is required')
  .max(500)
  .refine((value) => extractYouTubeVideoId(value) !== null, {
    message: 'Provide a valid YouTube watch, share, shorts or embed URL (or an 11-character video ID).',
  });

const audienceSchema = z.enum(['public', 'fitness']);

export const createTutorialSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).optional().default(''),
  category: z.string().trim().min(2).max(80),
  videoUrl: videoUrlSchema,
  audience: audienceSchema.default('public'),
  status: z.enum(['published', 'unpublished', 'pending', 'approved', 'rejected']).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

export const updateTutorialSchema = createTutorialSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'No tutorial changes were provided.' }
);

export const reviewTutorialSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  reason: z.string().trim().max(1000).optional().default(''),
});
