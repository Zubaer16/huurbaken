# Huurbaken

Huurbaken is a fictional direct buyer of rented homes and residential buildings in Germany. The 24-hour challenge demo collects fictional owner enquiries in Dutch and English.

[Live Dutch site](https://huurbaken-beta.vercel.app/nl) · [Live English site](https://huurbaken-beta.vercel.app/en) · [Brand assets](brand/README.md)

## Architecture

One Next.js App Router application on Vercel. Both language routes are prerendered. A small client layer handles the menu and form. The same application serves `POST /api/enquiries` and writes accepted enquiries to managed PostgreSQL. The enquiry API excludes enquiry payloads from its logs.

The server accepts UTF-8 JSON up to 8 KiB. Client-side validation provides localized feedback and server-side validation controls writes. The native form targets POST and stays disabled until hydration. An unchanged retry reuses its request ID. PostgreSQL serializes same-ID submissions and per-client writes in a transaction. A replay of the accepted payload succeeds without a new row, while reuse with different fields returns 409. The rate limiter allows five saved enquiries per client in any 15-minute window. Vercel supplies the client IP, which is converted to a keyed digest. Raw IP addresses are excluded from enquiry storage.

## Reviewer workspace

The English-language reviewer workspace lives at `/admin/enquiries`. The public Dutch and English routes remain prerendered; the protected workspace is rendered per request. The account is dedicated to the demo, not a full administrator or an operator account.

1. Sign in as `reviewer` using the dedicated password supplied privately by the operator.
2. Choose **Test Dutch form** or **Test English form**. The explicit `?review=1` mode preserves the regular public enquiry form and API. Click **Fill fictional sample**, choose a property type, then submit. The other fields must match the approved synthetic sample exactly. The server rejects changed sample fields or unauthenticated review-mode submissions.
3. Return to the workspace after the localized success message. The stored row appears newest first; **Download CSV** exports the same newest 200 eligible review records, within seven days. Each read is current, so concurrent submissions or cleanup may change the list between viewing and downloading. There are no pre-seeded rows by default.
4. Sign out when finished. The reviewer cannot edit or delete records. Ordinary public submissions (including identical-looking sample text) are private and never shown in the workspace. The review marker is derived on the server after authentication and validated against a database constraint. Existing rows remain private after migration. Only the selected property type and language may differ in review mode; use the regular public form for unrestricted fictional testing.

The reviewer session uses an eight-hour HMAC-signed, HTTP-only, SameSite=Strict, host-only cookie (Secure on Vercel/HTTPS). Sign-out clears the browser cookie; there is no server-side session revocation list, so rotating either reviewer secret invalidates outstanding sessions. The shared demo account is intended for trusted reviewers; it is not a per-person identity system. Sign-in attempts are limited to six per client per fixed 15-minute window by PostgreSQL, and the normal enquiry rate limit remains shared across public and reviewer submissions. Authentication and export enforce authorization on the server; protected responses are dynamic and no-store. CSV values are quoted, escaped and formula-neutralized. The workspace does not expose the database console, credentials, arbitrary public rows, or mutation endpoints.

### Reviewer configuration

Set `REVIEWER_PASSWORD` (a distinct random password, at least 24 characters) and `REVIEWER_SESSION_SECRET` (a separate random secret, at least 32 bytes) as server-only environment variables. Leave either unset to disable sign-in. Generate each locally using `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`; keep the session secret private and share only the dedicated reviewer password with authorized evaluators via the submission instructions. Never commit or paste database credentials or signing secrets into chat. Use a separate local password and signing secret from production.

## Local setup

1. Use Node.js 22 or newer and run `npm ci`.
2. Copy `.env.example` to `.env.local`. Point `DATABASE_URL` to a dedicated local PostgreSQL database and set `ENQUIRY_RATE_LIMIT_SECRET` to a random server-side secret of at least 32 bytes.
3. Configure the reviewer environment variables if testing the reviewer workspace. Run `npm run db:migrate` and `npm run dev`. Open [Dutch](http://localhost:3000/nl) or [English](http://localhost:3000/en).

## Testing

| Command                                           | What it verifies                                                                                                                    |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build`                                   | Production build and prerendered language pages                                                                                     |
| `npm run typecheck`                               | TypeScript across the app and tests                                                                                                 |
| `npm audit`                                       | Package advisories reported by the npm registry                                                                                     |
| `npx playwright install chromium` then `npm test` | Chromium tests against the production build on port 3041                                                                            |
| `npm run test:db`                                 | HTTP methods, body-size limits, validation, concurrency, idempotency, rate limits, persistence and retention                        |
| `npm run test:reviewer:unit`                      | Token integrity, expiry, secret rotation, same-origin checks, fixture validation, CSV and stream bounds (Node 22.6+ type stripping) |
| `npm run test:reviewer`                           | Real Chromium + PostgreSQL reviewer flow: sign-in, NL/EN persistence, isolation, CSV, sign-out, throttling                          |

Run `npm run build` before the browser tests. The browser suite intercepts the enquiry responses, so it runs without a database or writes to the public site. It covers keyboard navigation, localized form states and the responsive matrix at 320, 390, 768, 1024, 1440 and 1920 px in both languages.

For the database smoke test, use an empty local database whose name ends in `_test`. Apply the migrations, start the app with that test database and a fresh rate-limit secret, and point `TEST_DATABASE_URL` at the same database. The script defaults to app port 3000. Set `TEST_SITE_URL` for a different local port. Run `npm run test:db` followed by `npm run test:reviewer` against a fresh, empty, dedicated local database with both reviewer secrets configured in the app and test process. The database test removes its own records after successful verification; the reviewer test requires an empty database and removes its own test rows and test login counters. The server must use the same local test database as `TEST_DATABASE_URL`; do not run the smoke tests against production. Install Chromium before the reviewer smoke test. GitHub Actions runs the unit tests, browser suite and both integration scripts using an ephemeral PostgreSQL service.

## Vercel deployment

1. Connect the GitHub main branch and provision a dedicated Supabase PostgreSQL project. Keep the Supabase Data API disabled and enable RLS on the enquiry and reviewer login-limit tables.
2. Set the Supabase Transaction pooler URI as the server-only `DATABASE_URL` in Vercel. Also set `ENQUIRY_RATE_LIMIT_SECRET`, `REVIEWER_PASSWORD` and `REVIEWER_SESSION_SECRET` as distinct server secrets. Store credentials as Production Sensitive variables; rotate any previously exposed database password before deployment. Use `SITE_URL` only to override the canonical deployment origin.
   The server verifies the TLS certificate of Supabase pooler connections using the bundled public Supabase CA.
3. Apply all four migrations in order in the Supabase SQL Editor, or run `npm run db:migrate` against the target demo database using the Session pooler URI. On an existing deployment where 001–003 are applied, apply `004_reviewer.sql` before redeploying the new code. Confirm the server role can read and write enquiries and read/insert/update reviewer login counters; keep RLS enabled and the Data API disabled. Deploy or redeploy after configuring the environment.
4. Confirm both public routes, canonical URLs, hreflang, sitemap and robots. Verify a fictional enquiry in each language in an authorized demo environment, including the protected reviewer workspace and CSV. Do not perform live test writes without explicit authorization.

The Content Security Policy restricts base URLs, plug-ins, framing and form destinations. It preserves static rendering and Next.js hydration. A strict `script-src` policy is deferred because static pages use inline bootstrap scripts, while a per-request nonce requires dynamic rendering. Evaluate build-time hashes or a supported stricter CSP if requirements expand. The app also sends `nosniff`, `DENY` framing, referrer and permissions headers. [Next.js CSP guide](https://nextjs.org/docs/app/guides/content-security-policy)

## Demo data retention

Collect fictional data only. Maintain a seven-day cleanup threshold. The operator should run cleanup daily during the demo and decommission the dedicated database after the review. The demo has no automatic cleanup schedule.

- Set the intended demo database in the shell and run `npm run db:cleanup` for a count-only dry run.
- Check the target and count. Pass `-- --apply` to apply the seven-day retention policy. Recent records are preserved. The command prints aggregate counts and also removes reviewer login counters older than seven days. Apply migration 004 before using the updated cleanup command.
- Managed backups may retain records beyond this threshold according to provider settings.

## Known limitations

The public preview requires a configured production database before accepting enquiries. Review accepted enquiries in Supabase Table Editor or SQL Editor. The demo has no email notification, general-purpose admin dashboard or scheduled cleanup. The optional reviewer workspace deliberately shows only controlled fictional records. The protected workspace is English; all public content, form interactions and reviewer-mode instructions on public pages are Dutch and English. Use authorized demo environments for enquiry tests.

## Brand and AI usage

The [brand folder](brand/README.md) contains the original vector wordmark, favicon, palette and font names. The SVG uses outlined Manrope Variable glyphs and opens without an installed font. Codex assisted with the original implementation and verification. ChatGPT assisted with the reviewer workspace overlay, unit tests and integration test preparation. Runtime verification of the overlay must be recorded from actual local/CI and deployment results.

## Image

The illustrative streetscape at `public/images/leipzig.webp` was generated for this demo using the built-in ImageGen tool. It depicts a fictional Leipzig-style street. The hero uses pre-generated 480, 768 and 1120 px WebP variants chosen by the browser.

<details>
<summary>Generation prompt</summary>

Photorealistic architectural editorial photography for a fictional German residential property buyer. Landscape 3:2 photograph, eye-level looking diagonally along a credible quiet Leipzig residential block of attached late nineteenth-century German four-storey apartment buildings, regular elegant windows, warm muted ochre and cream plaster, subtle patina, some reddish accents, leafy tree on right, natural early autumn afternoon daylight, grey pavement and understated planted street edge. The real focal facade is in the middle, composition can be cropped to square, upper stories and sidewalks visible, no crowds, no signs with legible text and no branding. Sophisticated European property editorial, realistic colors, quiet everyday occupied residential architecture. Architectural photograph only, no text, no graphics, no UI.

</details>
