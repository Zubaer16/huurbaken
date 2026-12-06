# Huurbaken

Huurbaken is a fictional direct buyer of rented homes and residential buildings in Germany. The 24-hour challenge demo collects fictional owner enquiries in Dutch and English.

[Live Dutch site](https://huurbaken-beta.vercel.app/nl) · [Live English site](https://huurbaken-beta.vercel.app/en) · [Brand assets](brand/README.md)

## Architecture

One Next.js App Router application on Vercel. Both language routes are prerendered. A small client layer handles the menu and form. The same application serves `POST /api/enquiries` and writes accepted enquiries to managed PostgreSQL. The enquiry API excludes enquiry payloads from its logs.

The server accepts UTF-8 JSON up to 8 KiB. Client-side validation provides localized feedback and server-side validation controls writes. The native form targets POST and stays disabled until hydration. An unchanged retry reuses its request ID. PostgreSQL serializes same-ID submissions and per-client writes in a transaction. A replay of the accepted payload succeeds without a new row, while reuse with different fields returns 409. The rate limiter allows five saved enquiries per client in any 15-minute window. Vercel supplies the client IP, which is converted to a keyed digest. Raw IP addresses are excluded from enquiry storage.

## Admin dashboard (read-only)

Open `/admin` or `/admin/enquiries` for the English dashboard. Dutch and English admin routes are `/admin/nl/enquiries` and `/admin/en/enquiries`; login routes are `/admin/nl/login` and `/admin/en/login`. The admin header switches both languages without ending the session. The protected pages are rendered per request with the correct HTML language and localized copy, date formatting, errors, controls and CSV headers/values.

1. Sign in as `admin` using the dedicated password supplied privately by the operator.
2. Open the public Dutch or English website and submit the normal enquiry form using test data. The form can be used while signed out.
3. Open or refresh the dashboard after confirmation. It lists all stored enquiries newest first (date and ID as a stable tie-breaker), with server-side pagination, separate email and phone columns and the submission language. Default 20 records per page; select 10, 20, 50 or 100. Changing page size resets to page one. Switching the admin UI language or refreshing keeps page and size. Invalid query values fall back to safe defaults; out-of-range pages clamp to the last available page.
4. Choose **View details** (Dutch: **Details bekijken**) on a row to open the read-only enquiry dialog. It shows all submitted contact/property fields, original submission language, timestamp and optional message. Message text is displayed literally in its original language, with line breaks preserved; an empty message has a localized empty state. Close with the Close button or Escape; focus returns to the row action. On small screens scroll the table horizontally to the Actions column.
5. **Download CSV** exports the entire stored dataset, not only the current page, in the active admin language, including the original additional message as the last column (empty when absent). Counts and page rows use one read-only database snapshot; concurrent writes or cleanup can change results between requests. There is no review marker, seven-day read filter, or 200-row read cap. The optional operator cleanup policy still deletes expired records when explicitly run.
6. Sign out when finished. The account can view and export; no create, edit, or delete controls or data-mutation endpoints are provided to the admin.

All stored enquiries are visible to authenticated admins. This is a test-data-only challenge: use a dedicated demo database, do not collect or import real personal information, and never share credentials for an environment containing real records. Do not give evaluators the database console, database credentials, or signing secret. Revoke demo access by rotating secrets after evaluation.

The admin session uses an eight-hour HMAC-signed, HTTP-only, SameSite=Strict, host-only cookie (Secure on Vercel/HTTPS). Logout clears the browser cookie; rotating either admin secret invalidates outstanding sessions. The shared account is not a per-person identity system. PostgreSQL limits sign-in to six attempts per client per fixed 15-minute window. Authentication and export enforce authorization on the server; protected responses are dynamic and no-store. CSV cells are quoted, escaped and formula-neutralized. The CSV API is `/api/admin/export?locale=en` or `?locale=nl`; POST login/logout uses `/api/admin/session`.

### Admin configuration

Set `ADMIN_PASSWORD` (a distinct random password, at least 24 characters) and `ADMIN_SESSION_SECRET` (a separate random secret, at least 32 bytes) as server-only environment variables. Leave either unset to disable sign-in. Generate each locally using `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Use separate local and production credentials. The former `REVIEWER_PASSWORD` and `REVIEWER_SESSION_SECRET` are no longer read; configure the new names before deploying, then remove the old variables. The username and cookie have changed, so old sessions must sign in again. The old API paths are removed, not redirected.

## Local setup

1. Use Node.js 22 or newer and run `npm ci`.
2. Copy `.env.example` to `.env.local`. Point `DATABASE_URL` to a dedicated local PostgreSQL database and set `ENQUIRY_RATE_LIMIT_SECRET` to a random server-side secret of at least 32 bytes.
3. Configure the admin environment variables if testing the admin dashboard. Run `npm run db:migrate` and `npm run dev`. Open [Dutch](http://localhost:3000/nl) or [English](http://localhost:3000/en).

## Testing

| Command                                           | What it verifies                                                                                                                                                                                                                       |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build`                                   | Production build and prerendered language pages                                                                                                                                                                                        |
| `npm run typecheck`                               | TypeScript across the app and tests                                                                                                                                                                                                    |
| `npm audit`                                       | Package advisories reported by the npm registry                                                                                                                                                                                        |
| `npx playwright install chromium` then `npm test` | Chromium tests against the production build on port 3041                                                                                                                                                                               |
| `npm run test:db`                                 | HTTP methods, body-size limits, validation, concurrency, idempotency, rate limits, persistence and retention                                                                                                                           |
| `npm run test:admin:unit`                         | Token integrity, expiry, secret rotation, same-origin checks, CSV/message escaping, pagination, locale routes and stream bounds (Node 22.6+ type stripping)                                                                            |
| `npm run test:admin`                              | Real Chromium + PostgreSQL admin flow: sign-in, NL/EN persistence, auth boundaries, 207-row pagination, locale switching, read-only details and message/empty states, focus restoration, mobile dialog, full CSV, sign-out, throttling |

Run `npm run build` before the browser tests. The browser suite intercepts the enquiry responses, so it runs without a database or writes to the public site. It covers keyboard navigation, localized form states and the responsive matrix at 320, 390, 768, 1024, 1440 and 1920 px in both languages.

For the database smoke test, use an empty local database whose name ends in `_test`. Apply the migrations, start the app with that test database and a fresh rate-limit secret, and point `TEST_DATABASE_URL` at the same database. The script defaults to app port 3000. Set `TEST_SITE_URL` for a different local port. Run `npm run test:db` followed by `npm run test:admin` against a fresh, empty, dedicated local database with both admin secrets configured in the app and test process. The database test removes its own records after successful verification; the admin test requires an empty database and removes its own test rows and test login counters. The server must use the same local test database as `TEST_DATABASE_URL`; do not run the smoke tests against production. Install Chromium before the admin smoke test. GitHub Actions runs the unit tests, browser suite and both integration scripts using an ephemeral PostgreSQL service.

## Vercel deployment

1. Connect the GitHub main branch and provision a dedicated Supabase PostgreSQL project. Keep the Supabase Data API disabled and enable RLS on the enquiry and admin login-limit tables.
2. Set the Supabase Transaction pooler URI as the server-only `DATABASE_URL` in Vercel. Also set `ENQUIRY_RATE_LIMIT_SECRET`, `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` as distinct server secrets. Store credentials as Production Sensitive variables; rotate any previously exposed database password before deployment. Use `SITE_URL` only to override the canonical deployment origin.
   The server verifies the TLS certificate of Supabase pooler connections using the bundled public Supabase CA.
3. Apply all five migrations in order in the Supabase SQL Editor, or run `npm run db:migrate` against the target demo database using the Session pooler URI. On an existing deployment with migrations 001–004 applied, apply `005_admin.sql` before redeploying. It removes only the obsolete isolation marker/constraint/index, preserves every enquiry row, creates the RLS-enabled `admin_login_limits` table and adds the pagination index. Historical migration 004 and its technical counter table are retained for compatibility; migration 005 is idempotent. Confirm the server role can read and write enquiries and read/insert/update admin login counters; keep RLS enabled and the Data API disabled. Deploy or redeploy after configuring the environment.
4. Confirm both public routes, canonical URLs, hreflang, sitemap and robots. Verify a fictional enquiry in each language in an authorized demo environment, including the protected admin dashboard and CSV. Do not perform live test writes without explicit authorization.

The Content Security Policy restricts base URLs, plug-ins, framing and form destinations. It preserves static rendering and Next.js hydration. A strict `script-src` policy is deferred because static pages use inline bootstrap scripts, while a per-request nonce requires dynamic rendering. Evaluate build-time hashes or a supported stricter CSP if requirements expand. The app also sends `nosniff`, `DENY` framing, referrer and permissions headers. [Next.js CSP guide](https://nextjs.org/docs/app/guides/content-security-policy)

## Demo data retention

Collect fictional data only. Maintain a seven-day cleanup threshold. The operator should run cleanup daily during the demo and decommission the dedicated database after the review. The demo has no automatic cleanup schedule.

- Set the intended demo database in the shell and run `npm run db:cleanup` for a count-only dry run.
- Check the target and count. Pass `-- --apply` to apply the seven-day retention policy. Recent records are preserved. The command prints aggregate counts and also removes admin login counters older than seven days. Apply migrations 004 and 005 before using the updated cleanup command. Expired legacy login counters are also cleaned when applying.
- Managed backups may retain records beyond this threshold according to provider settings.

## Evaluator checklist

- Open the live HTTPS site in both languages and use the language switch. Check phone, tablet and desktop layouts.
- Submit a fictional enquiry with an optional message; use example.com contact details and no real personal information.
- With the privately supplied demo admin credentials, verify the new record, open its details, switch admin language and download CSV. The message stays in its submitted language. Sign out and confirm the dashboard is protected.
- Original logo, favicon, colors and fonts are in [brand/README.md](brand/README.md). Share the live URL and Git repository in the submission email. No signing or database secrets should be shared.

## Known limitations

The public preview requires a configured production database before accepting enquiries. Review accepted enquiries in the protected bilingual admin dashboard. Public content and form interactions are available in Dutch and English. The demo has no email notifications or scheduled cleanup. CSV is generated in memory for this small challenge dataset; a much larger production dataset would need a streaming or background export. Offset pagination is deterministic within a request, but live inserts/deletions may shift rows across requests. Use authorized demo environments for enquiry tests.

## Brand and AI usage

The [brand folder](brand/README.md) contains the original vector wordmark, favicon, palette and font names. The SVG uses outlined Manrope Variable glyphs and opens without an installed font. Codex assisted with the original implementation and verification. ChatGPT assisted with the admin workspace overlays, unit tests and integration test preparation. Runtime verification of the latest overlay must be recorded from actual local/CI and deployment results; the seven admin unit tests passed in the final details patch environment, but full dependency installation/build and PostgreSQL/browser tests were not available there.

## Image

The illustrative streetscape at `public/images/leipzig.webp` was generated for this demo using the built-in ImageGen tool. It depicts a fictional Leipzig-style street. The hero uses pre-generated 480, 640, 720, 768, 960 and 1120 px AVIF variants with the original 480, 768 and 1120 px WebP fallback. The browser selects a single candidate from the responsive picture; the existing crop, aspect ratio, alt text and high fetch priority are retained. The AVIF files were encoded from the existing source image (Pillow 12.3, Lanczos resize, quality 63, speed 4, 4:2:0). Public brand and language links disable speculative route prefetching; navigation still works on click.

<details>
<summary>Generation prompt</summary>

Photorealistic architectural editorial photography for a fictional German residential property buyer. Landscape 3:2 photograph, eye-level looking diagonally along a credible quiet Leipzig residential block of attached late nineteenth-century German four-storey apartment buildings, regular elegant windows, warm muted ochre and cream plaster, subtle patina, some reddish accents, leafy tree on right, natural early autumn afternoon daylight, grey pavement and understated planted street edge. The real focal facade is in the middle, composition can be cropped to square, upper stories and sidewalks visible, no crowds, no signs with legible text and no branding. Sophisticated European property editorial, realistic colors, quiet everyday occupied residential architecture. Architectural photograph only, no text, no graphics, no UI.

</details>
