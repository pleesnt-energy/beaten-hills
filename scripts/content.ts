export type ContentKind = 'releases' | 'shows' | 'dispatches' | 'signals' | 'broadcasts' | 'profile';

export type PublishedRecord = {
  id: string;
  title: string;
  category?: string;
  label?: string;
  body?: string;
  date?: string;
  venue?: string;
  location?: string;
  ticketUrl?: string;
  listeningUrl?: string;
  image?: string;
  altText?: string;
  description?: string;
  featured?: boolean;
  sourceUrl?: string;
};

export type SiteContent = {
  generatedAt: string;
  releases: PublishedRecord[];
  shows: PublishedRecord[];
  dispatches: PublishedRecord[];
  signals: PublishedRecord[];
  broadcasts: PublishedRecord[];
  profile: { biography: string; image?: string; altText?: string; links: Array<{ label: string; url: string }> };
};

export function classifyDatabase(title: string): ContentKind | undefined {
  const value = title.toLowerCase();
  if (/release|music/.test(value)) return 'releases';
  if (/show|date|event/.test(value)) return 'shows';
  if (/dispatch|culture|magazine/.test(value)) return 'dispatches';
  if (/signal|security/.test(value)) return 'signals';
  if (/broadcast|transmission|listening/.test(value)) return 'broadcasts';
  if (/profile|about|artist/.test(value)) return 'profile';
  return undefined;
}

export function isPublished(fields: Record<string, unknown>): boolean {
  const property = Object.entries(fields).find(([key]) => /^(status|published)$/i.test(key));
  const value = property?.[1];
  const status = String(value ?? '').toLowerCase();
  return value === true || status === 'published' || status === 'true' || status === 'approved';
}

const read = (source: Record<string, unknown>, ...keys: string[]): unknown => {
  const normalized = new Map(Object.entries(source).map(([key, value]) => [key.toLowerCase().replace(/[^a-z0-9]/g, ''), value]));
  for (const key of keys) {
    const value = normalized.get(key.toLowerCase().replace(/[^a-z0-9]/g, ''));
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return undefined;
};

const text = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value.trim() || undefined;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return undefined;
};

const absoluteUrl = (value: string | undefined): boolean => {
  if (!value) return false;
  try { return new URL(value).protocol === 'https:' || new URL(value).protocol === 'http:'; } catch { return false; }
};

const validImage = (value: string | undefined): boolean => Boolean(value && (value.startsWith('/assets/') || absoluteUrl(value)));

export function normalizeRecord(kind: ContentKind, id: string, fields: Record<string, unknown>): PublishedRecord {
  const title = text(read(fields, 'title', 'name', 'release title'));
  if (kind === 'profile') {
    return { id, title: title ?? 'Artist profile', body: text(read(fields, 'biography', 'bio', 'body', 'description')) };
  }
  return {
    id,
    title: title ?? '',
    category: text(read(fields, 'category', 'type', 'tag')),
    label: text(read(fields, 'category', 'type', 'tag')) ?? (kind === 'releases' ? 'RELEASE' : undefined),
    body: text(read(fields, 'body', 'content', 'summary', 'notes', 'biography')),
    description: text(read(fields, 'description', 'notes', 'body')),
    date: text(read(fields, 'release date', 'date', 'show date')),
    venue: text(read(fields, 'venue')),
    location: text(read(fields, 'location', 'city')),
    ticketUrl: text(read(fields, 'ticket url', 'tickets', 'ticket link')),
    listeningUrl: text(read(fields, 'listening url', 'listening link', 'soundcloud url', 'url')),
    image: text(read(fields, 'artwork', 'image', 'cover', 'artist image', 'photo')),
    altText: text(read(fields, 'alt text', 'image alt', 'artwork alt')),
    featured: read(fields, 'featured') === true || text(read(fields, 'featured'))?.toLowerCase() === 'true',
    sourceUrl: text(read(fields, 'source url', 'source', 'url')),
  };
}

export function validateContent(content: SiteContent): string[] {
  const errors: string[] = [];
  const requiredText = (value: string | undefined, path: string) => {
    if (!value?.trim()) errors.push(`${path} is required`);
  };
  for (const kind of ['releases', 'shows', 'dispatches', 'signals', 'broadcasts'] as const) {
    content[kind].forEach((record, index) => {
      const path = `${kind}[${index}]`;
      requiredText(record.title, `${path}.title`);
      if (kind === 'releases') {
        requiredText(record.date, `${path}.date`);
        requiredText(record.image, `${path}.image`);
        if (!absoluteUrl(record.listeningUrl)) errors.push(`${path}.listeningUrl must be an absolute HTTP(S) URL`);
        if (!validImage(record.image)) errors.push(`${path}.image must be an absolute HTTP(S) URL or copied asset path`);
      }
      if (kind === 'shows') {
        requiredText(record.date, `${path}.date`);
        requiredText(record.venue, `${path}.venue`);
        requiredText(record.location, `${path}.location`);
        if (record.ticketUrl && !absoluteUrl(record.ticketUrl)) errors.push(`${path}.ticketUrl must be an absolute HTTP(S) URL`);
      }
      if (kind === 'dispatches' || kind === 'signals' || kind === 'broadcasts') requiredText(record.body, `${path}.body`);
      if (record.sourceUrl && !absoluteUrl(record.sourceUrl)) errors.push(`${path}.sourceUrl must be an absolute HTTP(S) URL`);
    });
  }
  if (content.profile.image && !validImage(content.profile.image)) errors.push('profile.image must be an absolute HTTP(S) URL or copied asset path');
  content.profile.links.forEach((link, index) => {
    requiredText(link.label, `profile.links[${index}].label`);
    if (!absoluteUrl(link.url)) errors.push(`profile.links[${index}].url must be an absolute HTTP(S) URL`);
  });
  return errors;
}

export function emptySiteContent(): SiteContent {
  return { generatedAt: new Date(0).toISOString(), releases: [], shows: [], dispatches: [], signals: [], broadcasts: [], profile: { biography: '', links: [] } };
}
