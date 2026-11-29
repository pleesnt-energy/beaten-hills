import type { ApiClient, ArtistProfile, EditorialEntry, Release, ShowEntry, SiteContent } from './types';

type PublishedRecord = {
  id?: unknown;
  title?: unknown;
  category?: unknown;
  label?: unknown;
  body?: unknown;
  date?: unknown;
  venue?: unknown;
  location?: unknown;
  ticketUrl?: unknown;
  listeningUrl?: unknown;
  image?: unknown;
  altText?: unknown;
  description?: unknown;
  featured?: unknown;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown, fallback = ''): string => typeof value === 'string' ? value : fallback;
const assetUrl = (value: string): string => value.startsWith('/') && !value.startsWith('//')
  ? `${import.meta.env.BASE_URL}${value.slice(1)}`
  : value;

const records = (value: unknown): PublishedRecord[] => {
  if (!Array.isArray(value)) throw new Error('Generated content contains an invalid collection.');
  return value.filter(isRecord);
};

const release = (value: PublishedRecord, index: number): Release => ({
  id: text(value.id, `release-${index}`),
  title: text(value.title, 'Untitled release'),
  description: text(value.description, text(value.body)),
  ...(typeof value.date === 'string' && value.date ? { date: value.date } : {}),
  image: assetUrl(text(value.image)),
  listeningUrl: text(value.listeningUrl),
  label: text(value.label, 'RELEASE'),
  ...(value.featured === true ? { featured: true } : {}),
});

const show = (value: PublishedRecord, index: number): ShowEntry => ({
  id: text(value.id, `show-${index}`),
  title: text(value.title, 'Untitled show'),
  date: text(value.date),
  venue: text(value.venue),
  location: text(value.location),
  ...(typeof value.ticketUrl === 'string' ? { ticketUrl: value.ticketUrl } : {}),
});

const editorial = (value: PublishedRecord, index: number): EditorialEntry => ({
  id: text(value.id, `entry-${index}`),
  category: text(value.category, 'EDITORIAL'),
  title: text(value.title, 'Untitled entry'),
  body: text(value.body, text(value.description)),
  meta: text(value.label),
  ...(typeof value.date === 'string' && value.date ? { date: value.date } : {}),
  ...(typeof value.image === 'string' && value.image ? { image: assetUrl(value.image) } : {}),
});

const profile = (value: unknown): ArtistProfile => {
  if (!isRecord(value)) throw new Error('Generated content contains an invalid profile.');
  const links = Array.isArray(value.links) ? value.links.filter(isRecord).flatMap((link) => {
    if (typeof link.label !== 'string' || typeof link.url !== 'string') return [];
    return [{ label: link.label, url: link.url }];
  }) : [];
  return {
    biography: text(value.biography),
    ...(typeof value.image === 'string' ? { image: assetUrl(value.image) } : {}),
    ...(typeof value.altText === 'string' ? { altText: value.altText } : {}),
    links,
  };
};

const toSiteContent = (value: unknown): SiteContent => {
  if (!isRecord(value)) throw new Error('Generated content is not an object.');
  return {
    releases: records(value.releases).map(release).sort((left, right) => Number(Boolean(right.featured)) - Number(Boolean(left.featured))),
    shows: records(value.shows).map(show),
    dispatches: records(value.dispatches).map(editorial),
    signals: records(value.signals).map(editorial),
    broadcasts: records(value.broadcasts ?? []).map(editorial),
    profile: profile(value.profile),
  };
};

export const liveClient: ApiClient = {
  async getSiteContent() {
    const response = await fetch(`${import.meta.env.BASE_URL}content/site-content.json`, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Generated content request failed with status ${response.status}.`);
    return toSiteContent(await response.json());
  },
};