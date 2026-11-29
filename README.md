# Beaten Hills

A static React + Vite artist site. Approved site content is synced from Notion during the GitHub Actions build; generated content and media are not committed.

## Local setup

1. Install dependencies with `npm ci --prefix services/web`.
2. Put `NOTION_TOKEN` and `NOTION_SOURCE_PAGE_ID` in an ignored `.env.local` file for a live content sync.
3. Run `npm --prefix services/web run sync:notion`, `npm --prefix services/web run validate:content`, and `npm --prefix services/web run build`.

## GitHub Pages

This is a project site, so its repository can use a normal name such as `beaten-hills`. Only a user or organization root site requires the special `<owner>.github.io` repository name. The workflow builds and deploys on pushes to `main`, manual dispatch, and its scheduled sync.

Configure the repository's Actions settings with `NOTION_TOKEN` as a secret and `NOTION_SOURCE_PAGE_ID` as a variable. Enable GitHub Pages with GitHub Actions as the publishing source. On a personal account, a GitHub Pages site is publicly accessible; do not mark private material as published Notion content.

The repository ignores local environment files, editor settings, macOS metadata, generated content, and build output. Never commit credentials.
