# Notion publishing contract

The page identified by `NOTION_SOURCE_PAGE_ID` is the single approved publishing root. Share it with the integration used by `NOTION_TOKEN`. The sync discovers child databases recursively; database names classify the records: `Releases`/`Music`, `Shows`/`Dates`, `Dispatches`/`Culture`, `Signals`/`Security`, and `Profile`/`About`/`Artist`.

Only records with a `Published` checkbox set to true, or a `Status` value of `Published` or `Approved`, are emitted. Each database's `Status` select offers `Draft`, `Published`, and `Approved`; keep working records in `Draft`. Drafts are ignored. Required values are validated before the site can publish.

| Collection | Required properties | Optional properties |
|---|---|---|
| Releases | `Title`, `Release Date`, `Artwork` (Notion file/image), `Listening URL` | `Description`, `Category`, `Featured`, `Alt Text`, `Status` |
| Shows | `Title`, `Date`, `Venue`, `Location` | `Ticket URL`, `Status` |
| Dispatches | `Title`, `Body` (or `Summary`), `Status` | `Category`, `Source URL` |
| Signals | `Title`, `Body` (or `Summary`), `Status` | `Category`, `Source URL` |
| Profile | `Biography` (or `Bio`), `Status` when a profile record is supplied | `Artist Image`/`Image`, `Alt Text`, press/contact URL properties |

A root-page paragraph beginning `Biography:` may supply the profile biography instead of a profile database. Image/file media is downloaded during the build into `services/web/public/assets/`; expiring Notion URLs are not written into the published content. The generated JSON is build output, not hand-edited source. Keep the Notion token out of browser code, public environment variables, and committed files.

The publishing workflow runs on pushes to `main`, manual dispatch, and every 15 minutes. A creator can edit records in Notion without changing code: replace sample values, set a record to `Published` or `Approved`, then wait for the next scheduled run or dispatch the workflow manually. A successful run syncs, validates, builds, and deploys the site. The starter records in the live databases are labeled `SAMPLE` and remain `Draft` until replaced.
