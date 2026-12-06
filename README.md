# Huurbaken

Huurbaken is a fictional direct buyer of rented homes and residential buildings in Germany. The 24-hour challenge demo collects fictional owner enquiries in Dutch and English.

[Live Dutch site](https://huurbaken-beta.vercel.app/nl) · [Live English site](https://huurbaken-beta.vercel.app/en) · [Brand assets](brand/README.md)

## Architecture

One Next.js App Router application on Vercel. Both language routes are prerendered. A small client layer handles the menu and form. The same application serves `POST /api/enquiries` and writes accepted enquiries to managed PostgreSQL. The enquiry API excludes enquiry payloads from its logs.

The server accepts UTF-8 JSON up to 8 KiB. Client-side validation provides localized feedback and server-side validation controls writes. The native form targets POST and stays disabled until hydration. An unchanged retry reuses its request ID. PostgreSQL serializes same-ID submissions and per-client writes in a transaction. A replay of the accepted payload succeeds without a new row, while reuse with different fields returns 409. The rate limiter allows five saved enquiries per client in any 15-minute window. Vercel supplies the client IP, which is converted to a keyed digest. Raw IP addresses are excluded from enquiry storage.

## Local setup

1. Use Node.js 22 or newer and run `npm ci`.
2. Copy `.env.example` to `.env.local`. Point `DATABASE_URL` to a dedicated local PostgreSQL database and set `ENQUIRY_RATE_LIMIT_SECRET` to a random server-side secret of at least 32 bytes.
3. Run `npm run db:migrate` and `npm run dev`. Open [Dutch](http://localhost:3000/nl) or [English](http://localhost:3000/en).

## Testing

| Command | What it verifies |
| --- | --- |
| `npm run build` | Production build and prerendered language pages |
| `npm run typecheck` | TypeScript across the app and tests |
| `npm audit` | Package advisories reported by the npm registry |
| `npx playwright install chromium` then `npm test` | Chromium tests against the production build on port 3041 |
| `npm run test:db` | HTTP methods, body-size limits, validation, concurrency, idempotency, rate limits, persistence and retention |

Run `npm run build` before the browser tests. The browser suite intercepts the enquiry responses, so it runs without a database or writes to the public site. It covers keyboard navigation, localized form states and the responsive matrix at 320, 390, 768, 1024, 1440 and 1920 px in both languages.

For the database smoke test, use an empty local database whose name ends in `_test`. Apply the migrations, start the app with that test database and a fresh rate-limit secret, and point `TEST_DATABASE_URL` at the same database. The script defaults to app port 3000. Set `TEST_SITE_URL` for a different local port. GitHub Actions runs both suites using an ephemeral PostgreSQL service.

## Vercel deployment

1. Connect the GitHub main branch and provision a dedicated Supabase PostgreSQL project. Keep the Supabase Data API disabled and enable RLS on the enquiry table.
2. Set the Supabase Transaction pooler URI as the server-only `DATABASE_URL` in Vercel. Also set `ENQUIRY_RATE_LIMIT_SECRET` as a server secret. Use `SITE_URL` only to override the canonical deployment origin.
   The server verifies the TLS certificate of Supabase pooler connections using the bundled public Supabase CA.
3. Apply all three migrations in order in the Supabase SQL Editor, or run `npm run db:migrate` against the target demo database using the Session pooler URI. Deploy or redeploy after configuring the environment.
4. Confirm both public routes, canonical URLs, hreflang, sitemap and robots. Verify a fictional enquiry in each language in an authorized demo environment.

The Content Security Policy restricts base URLs, plug-ins, framing and form destinations. It preserves static rendering and Next.js hydration. A strict `script-src` policy is deferred because static pages use inline bootstrap scripts, while a per-request nonce requires dynamic rendering. Evaluate build-time hashes or a supported stricter CSP if requirements expand. The app also sends `nosniff`, `DENY` framing, referrer and permissions headers. [Next.js CSP guide](https://nextjs.org/docs/app/guides/content-security-policy)

## Demo data retention

Collect fictional data only. Maintain a seven-day cleanup threshold. The operator should run cleanup daily during the demo and decommission the dedicated database after the review. The demo has no automatic cleanup schedule.

- Set the intended demo database in the shell and run `npm run db:cleanup` for a count-only dry run.
- Check the target and count. Pass `-- --apply` to apply the seven-day retention policy. Recent records are preserved. The command prints aggregate counts.
- Managed backups may retain records beyond this threshold according to provider settings.

## Known limitations

The public preview requires a configured production database before accepting enquiries. Review accepted enquiries in Supabase Table Editor or SQL Editor. The demo has no email notification or admin dashboard. Use authorized demo environments for enquiry tests.

## Brand and AI usage

The [brand folder](brand/README.md) contains the original vector wordmark, favicon, palette and font names. The SVG uses outlined Manrope Variable glyphs and opens without an installed font. Codex assisted with implementation and verification.

## Image

The illustrative streetscape at `public/images/leipzig.webp` was generated for this demo using the built-in ImageGen tool. It depicts a fictional Leipzig-style street. The hero uses pre-generated 480, 768 and 1120 px WebP variants chosen by the browser.

<details>
<summary>Generation prompt</summary>

Photorealistic architectural editorial photography for a fictional German residential property buyer. Landscape 3:2 photograph, eye-level looking diagonally along a credible quiet Leipzig residential block of attached late nineteenth-century German four-storey apartment buildings, regular elegant windows, warm muted ochre and cream plaster, subtle patina, some reddish accents, leafy tree on right, natural early autumn afternoon daylight, grey pavement and understated planted street edge. The real focal facade is in the middle, composition can be cropped to square, upper stories and sidewalks visible, no crowds, no signs with legible text and no branding. Sophisticated European property editorial, realistic colors, quiet everyday occupied residential architecture. Architectural photograph only, no text, no graphics, no UI.

</details>
