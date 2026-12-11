// YouTube channel and podcast data (written by scripts/sync-youtube.mjs) plus helpers.
import data from '../data/youtube.json';

export interface Thumb { src: string; srcset: string; avif: string; width: number; height: number; large: string }
export interface Chapter { t: number; label: string; title: string }
export interface Episode {
  id: string;
  title: string;
  label: string | null;
  published: string | null;
  duration: number | null;
  summary: string;
  chapters: Chapter[];
  thumb: Thumb | null;
}
export interface ChannelVideo { id: string; title: string; published: string; short: boolean; thumb: Thumb | null }

export const channel = data.channel;
export const podcast = data.podcast;
export const episodes = data.episodes as Episode[];
export const videos = data.videos as ChannelVideo[];
export const latest = episodes[0];

export const PODCAST_PATH = '/podcast/';
export const episodeAnchor = (e: Episode) => `folge-${e.id}`;
export const watchUrl = (id: string, start = 0) => `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ''}`;
export const shortUrl = (id: string) => `https://www.youtube.com/shorts/${id}`;

const dateFmt = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Berlin' });
export const formatDate = (iso: string | null) => (iso ? dateFmt.format(new Date(iso)) : '');

/** 1695 → "28 Min.", 4372 → "1 Std. 13 Min." */
export function formatDuration(s: number | null) {
  if (!s) return '';
  const m = Math.round(s / 60);
  return m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std.${m % 60 ? ` ${m % 60} Min.` : ''}`;
}
/** ISO 8601 duration for schema.org, e.g. PT1H12M52S */
export function isoDuration(s: number | null) {
  if (!s) return undefined;
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${sec ? `${sec}S` : ''}`;
}
/** "5. Dez. 2026 · 28 Min." (whatever is known) */
export const episodeMeta = (e: Episode) => [e.label, formatDate(e.published), formatDuration(e.duration)].filter(Boolean).join(' · ');

/** Year of the first episode, for "seit 2023". */
export const since = podcast.firstPublished ? new Date(podcast.firstPublished).getFullYear() : null;
/** 202 → "200+" (stays true between syncs) */
export const roundDown = (n: number | null, step = 50) => (n && n >= step ? `${Math.floor(n / step) * step}+` : n ? String(n) : '');

/** schema.org VideoObject (only for episodes with a known upload date, which Google requires). */
export function videoLd(site: URL, e: Episode) {
  if (!e.published || !e.thumb) return null;
  return {
    '@type': 'VideoObject',
    name: e.title,
    description: e.summary || (e.chapters.length ? `Themen: ${e.chapters.map((c) => c.title).join(', ')}` : `${podcast.title} – der Podcast von Javelin Guitars`),
    thumbnailUrl: new URL(e.thumb.large, site).href,
    uploadDate: e.published,
    duration: isoDuration(e.duration),
    embedUrl: `https://www.youtube-nocookie.com/embed/${e.id}`,
    url: new URL(`${PODCAST_PATH}#${episodeAnchor(e)}`, site).href,
    ...(e.chapters.length
      ? {
          hasPart: e.chapters.map((c, i) => ({
            '@type': 'Clip',
            name: c.title,
            startOffset: c.t,
            ...(e.chapters[i + 1] ? { endOffset: e.chapters[i + 1].t } : e.duration ? { endOffset: e.duration } : {}),
            url: watchUrl(e.id, c.t),
          })),
        }
      : {}),
  };
}
