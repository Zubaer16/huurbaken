# Huurbaken

A Dutch and English enquiry site for a fictional company that buys rented residential property in Germany. Use fictional contact details only.

Live preview: [Dutch](https://huurbaken-beta.vercel.app/nl) · [English](https://huurbaken-beta.vercel.app/en).

## Run locally

1. Run `npm ci` on Node.js 22 or newer.
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL` for a dedicated PostgreSQL database. Set `ENQUIRY_RATE_LIMIT_SECRET` to a randomly generated secret.
3. Run `npm run db:migrate`, then `npm run dev`.
4. Open [Dutch](http://localhost:3000/nl) or [English](http://localhost:3000/en).

Run `npm run typecheck` and `npm run build` before pushing. For Vercel, configure `DATABASE_URL` and `ENQUIRY_RATE_LIMIT_SECRET` in the deployment environment and apply the SQL migrations to the target database. Set `SITE_URL` to the canonical production origin if using a custom domain.

## How enquiries work

Next.js prerenders both language pages. The form posts to the same application's `POST /api/enquiries` route. The handler validates the payload and inserts it into PostgreSQL using a parameterized query. It confirms receipt only after a successful write. Inspect fictional submissions in the database console.

The [brand folder](brand/README.md) has the original SVG wordmark, favicon, palette, and typefaces.

## Verification

Run `node scripts/smoke-enquiries.mjs` with `TEST_SITE_URL` and `TEST_DATABASE_URL` pointing to a local app and dedicated test database with the migrations applied. Use a fresh test database or rate-limiter secret per run. The test checks both routes, validation, the spam trap, concurrent retries, rate limiting and stored rows.

The form uses the same validation on the client and server. Retries reuse a request ID and PostgreSQL enforces uniqueness. The rate limit is five saved enquiries per client in 15 minutes. Vercel requests use a daily keyed digest of the platform-provided IP instead of storing the raw IP.

## Image

The illustrative streetscape at `public/images/leipzig.webp` was generated for this demo using the built-in ImageGen tool. It depicts a fictional Leipzig-style street. The hero uses pre-generated 480, 768 and 1120 px WebP variants chosen by the browser.

<details>
<summary>Generation prompt</summary>

Photorealistic architectural editorial photography for a fictional German residential property buyer. Landscape 3:2 photograph, eye-level looking diagonally along a credible quiet Leipzig residential block of attached late nineteenth-century German four-storey apartment buildings, regular elegant windows, warm muted ochre and cream plaster, subtle patina, some reddish accents, leafy tree on right, natural early autumn afternoon daylight, grey pavement and understated planted street edge. The real focal facade is in the middle, composition can be cropped to square, upper stories and sidewalks visible, no crowds, no signs with legible text and no branding. Sophisticated European property editorial, realistic colors, quiet everyday occupied residential architecture. Architectural photograph only, no text, no graphics, no UI.

</details>
