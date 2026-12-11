// Pulls the podcast "Irgendwas mit Gitarren!" and the latest channel videos from
// YouTube and writes src/data/youtube.json. Thumbnails are downloaded and served
// from our own domain, so no request goes to YouTube until a visitor presses play.
//
// Sources (no API key needed):
//  - RSS feeds of the channel and the podcast playlist (stable, latest 15 entries
//    with date and description)
//  - the public playlist page for the full episode list with durations
//  - the channel page for the video count
// The page scrapes are optional: if YouTube changes its markup, the feeds still work.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { optimize, saveMeta } from './lib/images.mjs';

const CHANNEL_ID = 'UCIwGsf1SrS3WHN2MVSBad5A';
const PLAYLIST_ID = 'PLEaRl6ni9y05-_tr_R2jhutj-BNA6aFVz';
const OUT = path.resolve(import.meta.dirname, '../src/data/youtube.json');
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (javelin-astro-sync)', 'Accept-Language': 'de-DE', Cookie: 'SOCS=CAI; CONSENT=YES+1' };

async function text(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.text();
}

const decode = (s = '') =>
  s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** "28:15" / "1:11:07" → seconds */
const toSeconds = (t) => t.split(':').map(Number).reduce((s, n) => s * 60 + n, 0);

/**
 * Episode titles carry the show name and numbering in many styles ("Irgendwas mit
 * Gitarren! Folge 13 - …", "… | Irgendwas mit Gitarren! S03E04", "… mp4"). The site
 * shows the show name separately, so keep the topic as title and the number as label.
 */
function cleanTitle(raw) {
  const full = decode(raw).replace(/\s+/g, ' ').trim();
  const ep = full.match(/\b(S\d{2}E\d{2})\b/i) || full.match(/\bFolge (\d+)\b/) || full.match(/#(\d+)\b/);
  const label = ep ? (/^S/i.test(ep[1]) ? ep[1].toUpperCase() : `Folge ${ep[1]}`) : /Sonderfolge/i.test(full) ? 'Sonderfolge' : null;
  const title = full
    .replace(/\s*\|?\s*Irgendwas mit (Gitarren|Javelin Guitars)!?\s*(-\s*(der\s+)?Podcast|Sonderfolge|S\d+E\d+|mp4)?\s*$/i, '')
    .replace(/^Irgendwas mit Gitarren!?\s*(Folge \d+|S\d+E\d+|\|\s*#\d+|-\s*S\d+E\d+)?\s*[-|:]?\s*/i, '')
    .replace(/\s*mp4$/i, '')
    .trim();
  return { title: title || full, label };
}

function parseFeed(xml) {
  return xml.split('<entry>').slice(1).map((e) => {
    const get = (re) => (e.match(re) || [])[1] ?? '';
    return {
      id: get(/<yt:videoId>([^<]+)/),
      title: decode(get(/<title>([^<]*)/)),
      published: get(/<published>([^<]+)/),
      short: /href="https:\/\/www\.youtube\.com\/shorts\//.test(e),
      description: decode(get(/<media:description>([\s\S]*?)<\/media:description>/)),
      views: Number(get(/<media:statistics views="(\d+)"/)) || null,
    };
  });
}

/** Splits a description into chapter marks ("10:05 Thema") and the remaining text. */
function parseDescription(desc) {
  const chapters = [];
  const rest = [];
  for (const raw of desc.split('\n')) {
    const line = raw.trim();
    const m = line.match(/^((?:\d{1,2}:)?\d{1,2}:\d{2})\s*[-–:]?\s+(.+)$/);
    if (m) chapters.push({ t: toSeconds(m[1]), label: m[1], title: m[2].trim() });
    // Links, handles and hashtag lines are YouTube furniture, not episode content.
    else if (line && !/https?:\/\/|^[@#]|^(#\S+\s*)+$/.test(line)) rest.push(line);
  }
  return { chapters: chapters.length >= 2 ? chapters : [], summary: rest.join(' ').slice(0, 420).trim() };
}

/** ytInitialData of a page, or null if it cannot be read. */
function initialData(html) {
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  try { return m ? JSON.parse(m[1]) : null; } catch { return null; }
}
function walk(node, fn) {
  if (!node || typeof node !== 'object') return;
  fn(node);
  for (const k in node) walk(node[k], fn);
}

/** Full playlist from the public playlist page: [{ id, title, duration }] in playlist order. */
async function playlistPage() {
  try {
    const data = initialData(await text(`https://www.youtube.com/playlist?list=${PLAYLIST_ID}`));
    const items = [];
    walk(data, (n) => {
      const v = n.lockupViewModel;
      if (!v?.contentId) return;
      let duration = null;
      walk(v.contentImage, (x) => { if (!duration && /^\d+(:\d{2}){1,2}$/.test(x.thumbnailBadgeViewModel?.text ?? '')) duration = x.thumbnailBadgeViewModel.text; });
      items.push({ id: v.contentId, title: v.metadata?.lockupMetadataViewModel?.title?.content ?? '', duration });
    });
    return items;
  } catch (err) {
    console.warn(`  ! Playlist-Seite nicht lesbar (${err.message}), nur RSS wird genutzt`);
    return [];
  }
}

async function channelStats() {
  try {
    const html = await text(`https://www.youtube.com/channel/${CHANNEL_ID}`);
    const videos = html.match(/"content":"([\d.]+) Videos"/);
    return { videos: videos ? Number(videos[1].replace(/\./g, '')) : null };
  } catch {
    return { videos: null };
  }
}

async function thumbnail(id, widths) {
  // maxresdefault (1280×720) exists for most uploads; hqdefault (480×360) always.
  const max = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  const head = await fetch(max, { method: 'HEAD' }).catch(() => null);
  return optimize(head?.ok ? max : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, widths);
}

async function main() {
  console.log('Sync YouTube');
  const [channelXml, podcastXml, playlist, stats] = await Promise.all([
    text(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`),
    text(`https://www.youtube.com/feeds/videos.xml?playlist_id=${PLAYLIST_ID}`),
    playlistPage(),
    channelStats(),
  ]);
  const channelFeed = parseFeed(channelXml);
  const podcastFeed = parseFeed(podcastXml);
  const fromFeed = new Map([...channelFeed, ...podcastFeed].map((v) => [v.id, v]));

  // Playlist order (newest first); fall back to the feed if the page could not be read.
  const list = playlist.length ? playlist : podcastFeed.map((v) => ({ id: v.id, title: v.title, duration: null }));
  const episodes = [];
  for (const item of list) {
    const feed = fromFeed.get(item.id);
    const { chapters, summary } = parseDescription(feed?.description ?? '');
    episodes.push({
      id: item.id,
      ...cleanTitle(feed?.title || item.title),
      published: feed?.published ?? null,
      duration: item.duration ? toSeconds(item.duration) : null,
      summary,
      chapters,
      thumb: await thumbnail(item.id, [400, 800, 1280]),
    });
    process.stdout.write('.');
  }
  console.log(`\n${episodes.length} Folgen`);

  const podcastIds = new Set(episodes.map((e) => e.id));
  const videos = [];
  for (const v of channelFeed.filter((x) => !podcastIds.has(x.id)).slice(0, 8)) {
    videos.push({ id: v.id, title: decode(v.title).replace(/\s*(#\S+\s*)+$/, '').trim(), published: v.published, short: v.short, thumb: await thumbnail(v.id, [400, 800]) });
  }
  console.log(`${videos.length} weitere Videos`);

  const out = {
    channel: {
      id: CHANNEL_ID,
      url: 'https://www.youtube.com/@JavelinGuitars',
      subscribeUrl: 'https://www.youtube.com/@JavelinGuitars?sub_confirmation=1',
      videoCount: stats.videos,
    },
    podcast: {
      title: 'Irgendwas mit Gitarren!',
      url: `https://www.youtube.com/playlist?list=${PLAYLIST_ID}`,
      episodeCount: episodes.length,
      firstPublished: podcastXml.match(/<published>([^<]+)/)?.[1] ?? null,
    },
    episodes,
    videos,
    syncedAt: new Date().toISOString(),
  };
  await writeFile(OUT, JSON.stringify(out, null, 1));
  await saveMeta();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
