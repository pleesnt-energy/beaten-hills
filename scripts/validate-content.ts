import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateContent, type SiteContent } from './content';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentPath = path.join(root, 'services/web/public/content/site-content.json');

async function main(): Promise<void> {
  let content: SiteContent;
  try {
    content = JSON.parse(await readFile(contentPath, 'utf8')) as SiteContent;
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'unknown read error';
    throw new Error(`Generated content is missing or invalid at ${path.relative(root, contentPath)}: ${detail}`);
  }
  const errors = validateContent(content);
  if (errors.length) throw new Error(`Generated content is invalid:\n- ${errors.join('\n- ')}`);
  console.log('Generated Notion content passed validation.');
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Content validation failed.');
  process.exitCode = 1;
});
