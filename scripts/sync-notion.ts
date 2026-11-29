import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyDatabase, isPublished, normalizeRecord, type ContentKind, type PublishedRecord, type SiteContent, validateContent } from './content';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiVersion = '2022-06-28';
const outputFile = path.join(root, 'services/web/public/content/site-content.json');
const assetsDir = path.join(root, 'services/web/public/assets');

async function loadLocalEnv(): Promise<void> {
  for (const filename of ['.env.local', '.env']) {
    try {
      const source = await readFile(path.join(root, filename), 'utf8');
      for (const line of source.split(/\r?\n/)) {
        const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
        if (!match || process.env[match[1]]) continue;
        process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
      }
    } catch {
      // CI supplies env through secrets; local env files are optional.
    }
  }
}

async function notion<T>(endpoint: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`https://api.notion.com/v1/${endpoint}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
      'Notion-Version': apiVersion,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  if (!response.ok) throw new Error(`Notion API ${endpoint} failed (${response.status}): ${await response.text()}`);
  return response.json() as Promise<T>;
}

type NotionBlock = { id: string; type: string; has_children?: boolean; [key: string]: unknown };
type BlockPage = { results: NotionBlock[]; has_more: boolean; next_cursor?: string };
type NotionPage = { id: string; url?: string; properties?: Record<string, unknown> };

async function listChildren(blockId: string): Promise<NotionBlock[]> {
  const blocks: NotionBlock[] = [];
  let cursor: string | undefined;
  do {
    const params = new URLSearchParams({ page_size: '100' });
    if (cursor) params.set('start_cursor', cursor);
    const page = await notion<BlockPage>(`blocks/${blockId}/children?${params}`);
    blocks.push(...page.results);
    cursor = page.has_more ? page.next_cursor : undefined;
  } while (cursor);
  return blocks;
}

function richText(value: unknown): string {
  if (!Array.isArray(value)) return '';
  return value.map((item) => typeof item === 'object' && item !== null && 'plain_text' in item ? String(item.plain_text) : '').join('').trim();
}

function propertyValue(property: unknown): unknown {
  if (typeof property !== 'object' || property === null || !('type' in property)) return undefined;
  const value = property as Record<string, unknown>;
  switch (value.type) {
    case 'title': case 'rich_text': return richText(value[value.type]);
    case 'url': case 'email': case 'phone_number': case 'number': case 'checkbox': return value[value.type];
    case 'date': {
      const date = value.date as { start?: string } | null;
      return date?.start;
    }
    case 'select': case 'status': {
      const option = value[value.type] as { name?: string } | null;
      return option?.name;
    }
    case 'multi_select': {
      const options = value.multi_select as Array<{ name?: string }>;
      return options?.map((option) => option.name).filter(Boolean).join(', ');
    }
    case 'files': {
      const files = value.files as Array<{ name?: string; file?: { url?: string }; external?: { url?: string } }>;
      return files?.[0]?.file?.url ?? files?.[0]?.external?.url;
    }
    default: return undefined;
  }
}

function pageFields(page: NotionPage): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const [name, property] of Object.entries(page.properties ?? {})) fields[name] = propertyValue(property);
  fields.sourceUrl = page.url;
  return fields;
}

async function pageBody(pageId: string): Promise<string> {
  const blocks = await listChildren(pageId);
  const parts: string[] = [];
  for (const block of blocks) {
    const value = block[block.type] as { rich_text?: unknown } | undefined;
    if (value?.rich_text) {
      const paragraph = richText(value.rich_text);
      if (paragraph) parts.push(paragraph);
    }
    if (block.has_children) {
      const nested = await pageBody(block.id);
      if (nested) parts.push(nested);
    }
  }
  return parts.join('\n\n');
}

async function queryDatabase(databaseId: string): Promise<NotionPage[]> {
  const results: NotionPage[] = [];
  let start_cursor: string | undefined;
  do {
    const page = await notion<{ results: NotionPage[]; has_more: boolean; next_cursor?: string }>(`databases/${databaseId}/query`, {
      method: 'POST', body: JSON.stringify({ page_size: 100, ...(start_cursor ? { start_cursor } : {}) }),
    });
    results.push(...page.results);
    start_cursor = page.has_more ? page.next_cursor : undefined;
  } while (start_cursor);
  return results;
}

async function copyImage(record: { id: string; title: string; image?: string }): Promise<void> {
  if (!record.image || record.image.startsWith('/assets/')) return;
  const response = await fetch(record.image);
  if (!response.ok) throw new Error(`Could not download media for ${record.title || record.id} (${response.status}).`);
  await mkdir(assetsDir, { recursive: true });
  const contentType = response.headers.get('content-type')?.split(';')[0] ?? 'image/jpeg';
  const extension = ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif' } as Record<string, string>)[contentType];
  if (!extension) throw new Error(`Unsupported image content type ${contentType} for ${record.title || record.id}.`);
  const filename = `${record.id.replace(/[^a-zA-Z0-9_-]/g, '-')}${extension}`;
  await writeFile(path.join(assetsDir, filename), new Uint8Array(await response.arrayBuffer()));
  record.image = `/assets/${filename}`;
}

async function main(): Promise<void> {
  await loadLocalEnv();
  if (!process.env.NOTION_TOKEN || !process.env.NOTION_SOURCE_PAGE_ID) {
    throw new Error('NOTION_TOKEN and NOTION_SOURCE_PAGE_ID are required for a publishing sync. Add them to .env.local locally or configure repository secrets/variables.');
  }
  const pageId = process.env.NOTION_SOURCE_PAGE_ID;
  const collections: Record<Exclude<ContentKind, 'profile'>, PublishedRecord[]> = { releases: [], shows: [], dispatches: [], signals: [], broadcasts: [] };
  const content: SiteContent = { generatedAt: new Date().toISOString(), ...collections, profile: { biography: '', links: [] } };
  const seen = new Set<string>();

  async function walk(blockId: string, inheritedKind?: ContentKind, depth = 0): Promise<void> {
    if (depth > 4 || seen.has(blockId)) return;
    seen.add(blockId);
    for (const block of await listChildren(blockId)) {
      if (block.type === 'child_database') {
        const database = block.child_database as { title?: string };
        const kind = classifyDatabase(database?.title ?? '') ?? inheritedKind;
        if (!kind) continue;
        for (const page of await queryDatabase(block.id)) {
          const fields = pageFields(page);
          if (!fields.body && !fields.content && !fields.summary && !fields.description && !fields.biography) {
            const nativeBody = await pageBody(page.id);
            if (nativeBody) fields.body = nativeBody;
          }
          if (!isPublished(fields)) continue;
          if (kind === 'profile') {
            const bio = String(fields.biography ?? fields.bio ?? fields.body ?? fields.description ?? '').trim();
            if (bio) content.profile.biography = bio;
            const image = String(fields['artist image'] ?? fields.image ?? fields.photo ?? '').trim();
            if (image) content.profile.image = image;
            const altText = String(fields['alt text'] ?? '').trim();
            if (altText) content.profile.altText = altText;
            content.profile.links = Object.entries(fields)
              .filter(([name, value]) => name !== 'sourceUrl' && /https?:\/\//i.test(String(value ?? '')) && !/image|artwork|photo/i.test(name))
              .map(([name, value]) => ({ label: name.replace(/url$/i, '').trim() || 'External link', url: String(value) }));
            continue;
          }
          collections[kind].push(normalizeRecord(kind, page.id, fields));
        }
      } else if ((block.type === 'child_page' || block.type === 'heading_2') && block.has_children) {
        const childId = block.id;
        const title = block.type === 'child_page' ? String((block.child_page as { title?: string })?.title ?? '') : richText((block.heading_2 as { rich_text?: unknown })?.rich_text);
        await walk(childId, classifyDatabase(title) ?? inheritedKind, depth + 1);
      } else if (block.type === 'paragraph') {
        const text = richText((block.paragraph as { rich_text?: unknown })?.rich_text);
        if (/^bio(?:graphy)?:/i.test(text)) content.profile.biography = text.replace(/^bio(?:graphy)?:\s*/i, '');
      }
    }
  }

  await walk(pageId);
  const profileRecord = content.profile.biography ? undefined : collections.dispatches.find((record) => record.category?.toLowerCase() === 'biography');
  if (profileRecord?.body) content.profile.biography = profileRecord.body;
  for (const record of [...collections.releases, ...collections.dispatches, ...collections.signals]) await copyImage(record);
  if (content.profile.image) {
    const profileAsset = { id: 'artist-profile', title: 'Artist profile', image: content.profile.image };
    await copyImage(profileAsset);
    content.profile.image = profileAsset.image;
  }

  const errors = validateContent(content);
  if (errors.length) throw new Error(`Notion content validation failed:\n- ${errors.join('\n- ')}`);
  await mkdir(path.dirname(outputFile), { recursive: true });
  await writeFile(outputFile, `${JSON.stringify(content, null, 2)}\n`, 'utf8');
  console.log(`Synced Notion content to ${path.relative(root, outputFile)} (${Object.values(collections).reduce((sum, records) => sum + records.length, 0)} published records).`);
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Notion sync failed.');
  process.exitCode = 1;
});
