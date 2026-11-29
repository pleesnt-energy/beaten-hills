import { describe, expect, it } from 'vitest';
import { classifyDatabase, isPublished, normalizeRecord, validateContent, type SiteContent } from '../../../scripts/content';
import fixture from './fixtures/site-content.json';

const example = fixture as SiteContent;

describe('Notion content normalization and validation', () => {
  it('normalizes property names consistently', () => {
    const record = normalizeRecord('releases', 'release-id', {
      Title: 'Fixture title',
      'Release Date': '2026-02-03',
      Artwork: 'https://example.com/art.jpg',
      'Listening URL': 'https://soundcloud.com/beatenhills',
    });
    expect(record).toMatchObject({ title: 'Fixture title', date: '2026-02-03', image: 'https://example.com/art.jpg', listeningUrl: 'https://soundcloud.com/beatenhills' });
  });

  it('routes broadcast databases into the broadcast collection', () => {
    expect(classifyDatabase('Broadcast Notes')).toBe('broadcasts');
    expect(classifyDatabase('Transmission 001')).toBe('broadcasts');
  });

  it('keeps draft records out of the published feed', () => {
    expect(isPublished({ status: 'Draft' })).toBe(false);
    expect(isPublished({ status: 'Published' })).toBe(true);
    expect(isPublished({ published: true })).toBe(true);
    expect(isPublished({ Status: 'Published' })).toBe(true);
  });

  it('accepts a complete fixture with explicit example content', () => {
    expect(validateContent(example)).toEqual([]);
  });

  it('reports missing required publishing fields', () => {
    const invalid = { ...example, releases: [{ id: 'missing-fields', title: '', date: '', image: '', listeningUrl: '' }] };
    expect(validateContent(invalid)).toEqual(expect.arrayContaining([
      'releases[0].title is required',
      'releases[0].date is required',
      'releases[0].image is required',
      'releases[0].listeningUrl must be an absolute HTTP(S) URL',
    ]));
  });
});
