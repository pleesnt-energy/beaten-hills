# Integration hand-off

## Runtime and commands
- Backend: none. Static React + Vite site; no application server, Azure runtime, API service, database, or health endpoint.
- Frontend: `services/web/`
- Dev: `npm --prefix services/web run dev` (Vite; default port 5173)
- Build: `npm --prefix services/web run build`
- Tests: `npm --prefix services/web test`
- Publishing-only sync: `npm --prefix services/web run sync:notion`, then `npm --prefix services/web run validate:content`, then build. Requires `NOTION_TOKEN` and `NOTION_SOURCE_PAGE_ID`; local `.env.local` is ignored, CI uses GitHub secret/variable.
- Static content artifact: `services/web/public/content/site-content.json`; copied media: `services/web/public/assets/`. Both are generated and ignored. Sync implementation and field contract: `scripts/sync-notion.ts`, `scripts/content.ts`, `.azure/notion-content-contract.md`.

## Frontend live-data seam
- Swap only `services/web/src/api/index.ts` from `mockClient` to a typed client reading the generated `/content/site-content.json` from the same static origin (respect `import.meta.env.BASE_URL` for project Pages paths).
- Match the existing `ApiClient` interface in `services/web/src/api/types.ts`; map the normalized payload in `scripts/content.ts` to the frontend shape there. Do not rewrite page call sites or import mock data outside `src/api/`.
- After the seam works, remove mock-only `services/web/src/api/mockClient.ts`, `services/web/src/mocks/data.ts`, `services/web/src/api/previewState.ts`, and the dev-only PreviewSwitcher in `services/web/src/App.tsx`. Preserve/update `src/api/types.ts` as the live-client contract and retain fixture tests.
- There are no frontend auth/session files, no protected routes, and no shared workspace package/import alias.

## Page/API inventory
- `GET /` — static home document (latest release, broadcast, upcoming-date feature)
- `GET /music` — static release catalogue and SoundCloud destination
- `GET /about` — static profile
- `GET /broadcast`, `GET /dispatches`, `GET /signals` — additional editorial pages from the approved UI design
- Upcoming and past dates remain a Notion-backed section inside Home and Broadcast; there is no public `/shows` route.
- No `/api/*` endpoints. Notion API calls occur only during build; never in browser code.

## Data and migration requirements
- Database: none. Do not create a database, schema migrations, migration directory, or seed data. No SQL/PostgreSQL/Azure SQL connection variables.
- No application API health checks or backend smoke tests apply. Verify static content validation, frontend build, route rendering, and Pages artifact instead.
- Content contract: only Notion records marked Published/Approved are emitted. Required fields and media/link validation fail the build; missing credentials fail the publishing sync. Downloaded media is copied locally to repository-generated assets.

## Services
- Essential: Notion API (build-time source; `NOTION_TOKEN`, `NOTION_SOURCE_PAGE_ID`), GitHub Actions (sync/validate/test/build/deploy), GitHub Pages (static hosting).
- Enhancement: Azure Blob Storage, future-only and not implemented; repository-local assets remain the fallback. Do not make the current build depend on Azure.
