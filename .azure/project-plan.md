# Project Plan

**Status**: Awaiting Integration
**Created**: 2026-11-29
**Mode**: NEW
**Execution Mode**: auto

---

## 1. Project Overview

**Goal**: Build a polished, static creator website for Beaten Hills. Notion is the publishing source of truth: a real build-time sync fetches approved Notion content and referenced media, then GitHub Actions builds and publishes the generated site to GitHub Pages. Keep the prototype noncommercial, repository-owned, and usable without an application server or Azure runtime dependency. Every content-sync, rendering, and build module is independently testable. Creative direction and deferred ideas are recorded in [.azure/beaten-hills-persona.md](beaten-hills-persona.md).

**App Type**: Static website (frontend only)

**API Login**: No

**Mode**: NEW

**Deployment Plan**: No deployment plan found

---

## 2. Frontend — Web App

| Component | Technology |
|-----------|-----------|
| **Language** | TypeScript |
| **Framework** | React + Vite |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |

The website is statically generated; it has no runtime API, user accounts, checkout, or server-side application. A Node-based build step reads Notion content using a server-side token, normalizes and validates it, copies permitted media into the generated static assets, and then builds the React site. Never expose the Notion token in browser code or the generated bundle. In local development, use an ignored `.env.local` and fixture-backed tests; in GitHub Actions, use repository secrets and variables. A missing token, inaccessible source, or invalid required content fails publishing rather than silently deploying stale or partial content.

The public prototype is deployed from the artist-controlled GitHub repository using GitHub Pages and GitHub Actions. Configure Vite's base path for the repository URL when using a project Pages site. Keep large media in the repository-generated output for the prototype. Azure Blob Storage is not on the critical path; it is an optional future media-hosting enhancement only, with local/repository assets as the fallback.

---

## 3. Services Required

| Azure Service | Role in App | Environment Variable | Default Value (Local) | Classification |
|---------------|------------|---------------------|----------------------|----------------|
| GitHub Pages | Static hosting for the Beaten Hills prototype; publish the Vite build from the repository | `VITE_SITE_URL` | `http://localhost:5173/` | Essential |
| GitHub Actions | Run the Notion sync, validation, static build, and GitHub Pages deployment on an approved push or manual dispatch | `NOTION_TOKEN`, `NOTION_SOURCE_PAGE_ID` | `.env.local` values for local sync; tests use committed fixtures | Essential |
| Notion API | Build-time source for artist pages, release metadata, show dates, outbound links, and media references; no browser-side API calls | `NOTION_TOKEN`, `NOTION_SOURCE_PAGE_ID` | Local `.env.local`; no live dependency for fixture-backed tests | Essential |
| Blob Storage | Optional future hosting for large media; not required by the prototype and must not block builds or deploys | `STORAGE_CONNECTION_STRING` | `UseDevelopmentStorage=true` only if the optional media adapter is enabled locally | Enhancement |

Notion and GitHub are external platforms, not Azure dependencies. No Azure-hosted backend or database is required for this GitHub Pages release. If a future media adapter uses Blob Storage, it must be isolated behind a content-asset interface and fall back to repository assets; do not make the static site or Notion publishing pipeline depend on Azure availability.

---

## 4. Prerequisites

### Run

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Node.js | frontend | ✅ | v20.14.0 |
| npm | frontend | ✅ | 10.7.0 |

### Debug

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Google Chrome | frontend | ✅ | 150.0.7871.125 |

No Docker/Compose emulator, Azure Functions tooling, or Functions VS Code extension is required for this static prototype. Recheck the detected tools if the host environment changes. Any future tool that cannot be confirmed should be verified before proceeding.

---

## 6. Design System & UI

**Component Library**: Fluent UI v9
**Style Direction**: A cinematic, editorial music-artist site with a dusk-on-the-hills atmosphere: deep pine and ink tones anchor the experience, warm paper surfaces keep long-form writing readable, and restrained brass accents highlight listening and show actions. Use generous image-led spacing, clear type contrast, and quiet transitions rather than dashboard-like panels.
**Typography**: Georgia for editorial display headings, Inter/system-ui for body copy and controls

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `primary` | `#24443B` | Beaten Hills identity, active navigation, and primary listening/publishing links |
| `accent` | `#B28A55` | Warm brass highlights for release metadata, show dates, and secondary emphasis |
| `surface` | `#F4F0E7` | Warm paper background for the public artist pages |
| `text` | `#202723` | High-contrast headings and body copy on the paper surface |
| `muted` | `#68736D` | Captions, release dates, source notes, and secondary metadata |
| `border` | `#D9D4C8` | Quiet dividers around content groups and media placeholders |

### Pages

| Page | Route | Purpose | Layout |
|------|-------|---------|--------|
| Home | `/` | Introduce Beaten Hills and direct visitors to music, live dates, and the artist story | `header, nav, hero, grid, footer` |
| Music | `/music` | Present Notion-published releases, artwork, listening links, and release details | `header, nav, main, card-list, footer` |
| Broadcast | `/broadcast` | Present SoundCloud listening, broadcast notes, future audiovisual experiments, and any real show dates | `header, nav, player-feature, editorial-list, footer` |
| Dispatches | `/dispatches` | Present short culture and internet dispatches sourced from Notion | `header, nav, editorial-list, footer` |
| Signals | `/signals` | Present plainspoken cybersecurity and digital-life notes sourced from Notion | `header, nav, editorial-list, footer` |
| About | `/about` | Present the artist biography and selected imagery sourced through Notion | `header, nav, split(main|media), footer` |

### Sample Content

Use the known artist name and publishing destinations below as real sample values. Release titles, show details, biography, and artwork are supplied from Notion; do not invent real-world releases, venues, dates, or biography claims when those records have not been provided. Fixture-backed previews and tests use clearly labeled example content until the creator's Notion records are connected.

Home — artist/site publishing content:
| Artist | Site sections | Content source | Publish target |
|---------|---------------|----------------|----------------|
| Beaten Hills | Music · Broadcast · Dispatches · Signals · About | Notion | GitHub Pages |
| Beaten Hills | Latest release feature | Notion release record | `/music` |
| Beaten Hills | Upcoming dates feature | Notion show records | `/` and `/broadcast` |

Music — release records:
| Record | Required Notion fields | Rendered content | Link behavior |
|--------|------------------------|------------------|---------------|
| Published release | Title · release date · artwork · listening URL | Release card with date and artwork | External listening link |
| Featured release | Featured flag · title · artwork · listening URL | Home-page feature and Music page entry | External listening link |
| Archived release | Title · release date · artwork · listening URL | Chronological release entry | External listening link |

Broadcast — live-date records:
| Record | Required Notion fields | Rendered content | State |
|--------|------------------------|------------------|-------|
| Upcoming show | Date · venue · location · ticket URL | Upcoming live-date entry | Ticket link only when supplied |
| Past show | Date · venue · location | Past-date entry | No ticket action |
| Empty schedule | No future show records | Purposeful “No upcoming dates” state | Link to the artist's music |

About — artist profile content:
| Content block | Notion fields | Rendered content | Media treatment |
|---------------|---------------|------------------|-----------------|
| Artist biography | Biography text | Readable long-form profile | Neutral image placeholder until artwork is supplied |
| Press/contact links | Label · URL | Compact external-link list | Text-first, accessible links |
| Artist image | Image/file reference · alt text | Editorial image region | Repository asset copied by the build sync |

---

## 7. Project Structure

```text
cross-clone/
├── .azure/
│   └── project-plan.md
├── .github/
│   └── workflows/
│       └── publish-pages.yml          # Notion sync, validation, build, and Pages deploy
├── package.json                       # npm scripts and dependencies
├── vite.config.ts                     # GitHub Pages base path and static build
├── tsconfig.json
├── .env.example                       # Names only; never commit secrets
├── public/
│   └── assets/                         # Generated/copied public media
├── scripts/
│   ├── sync-notion.ts                  # Server-side Notion API fetch and content normalization
│   └── validate-content.ts             # Required-field and link validation
├── src/
│   ├── content/                        # Typed normalized content contracts
│   ├── components/                     # Fluent UI v9 site primitives
│   ├── pages/                          # Home, Music, Shows, and About routes
│   ├── styles/                         # Brand tokens and responsive styles
│   └── main.tsx
├── content/
│   └── generated/                      # Build output from Notion; do not edit by hand
└── tests/
    ├── fixtures/                       # Sanitized Notion response fixtures
    ├── sync-notion.test.ts
    ├── validate-content.test.ts
    └── pages.test.tsx
```

---

## 8. Route Definitions

| # | Method | Path | Description | Request Body | Response Body | Status Codes |
|---|--------|------|-------------|-------------|--------------|-------------|
| 1 | GET | `/` | Static Beaten Hills landing page | — | Rendered Home document | 200 |
| 2 | GET | `/music` | Static release catalogue generated from Notion content | — | Rendered Music document | 200 |
| 3 | GET | `/broadcast` | Static broadcast page with embedded upcoming dates generated from Notion content | — | Rendered Broadcast document | 200 |
| 4 | GET | `/dispatches` | Static culture dispatches generated from Notion content | — | Rendered Dispatches document | 200 |
| 5 | GET | `/signals` | Static signals generated from Notion content | — | Rendered Signals document | 200 |
| 6 | GET | `/about` | Static artist profile generated from Notion content | — | Rendered About document | 200 |

The prototype has no application API routes. Notion requests happen only in the build/publishing process; the browser receives static files and media.

---

## 9. Next Steps

1. Run **azure-project-scaffold** to execute this plan
2. Run **azure-project-integrate** to wire the frontend to live data, smoke-test the backend, and create the migrations
3. Run **azure-debug-plan** → **azure-debug-generate** for Docker emulators and VS Code debugging
4. Run the **azure-deploy** agent when ready; it uses **azure-app-onboard** for architecture, cost estimation, IaC generation, provisioning, and health verification
