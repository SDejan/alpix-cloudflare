# ALPIX website — Cloudflare release 1.1.6

Astro static website with a Cloudflare Worker endpoint for calendar order emails. The project is designed to deploy from the existing GitHub repository to Cloudflare Workers.

## Fixing the Cloudflare build (read this first)

This release's build failed on Cloudflare because `wrangler.jsonc` had `compatibility_date` set to a future date, and no `package-lock.json` was committed (so installs were not reproducible and could silently pick up a breaking dependency major). Both are fixed: `compatibility_date` is now pinned to a stable past date, `nodejs_compat` is enabled, `package.json` pins an `engines.node` version, and dependency ranges were tightened from `^` to `~` so patch-only updates are installed.

**Before your first push**, run `npm install` locally once and commit the generated `package-lock.json` — Cloudflare Workers Builds will then use `npm ci` for a fully reproducible install. Without a committed lockfile the build can still drift over time.

## What's included

- Existing Astro website and gallery content.
- Homepage slideshow using only the eight photos supplied in `New folder_30pct.zip`.
- Supplied calendar cover image added to the calendar overview and order page. The JPEG is exported at quality 30.
- Cloudflare Worker serving the static Astro build and handling `POST /api/order`.
- Calendar orders use Resend for admin and customer emails. Online payment is not configured.

## Local development

```bash
npm install
npm run dev
```

The Astro dev server previews the static pages. To test the Worker and `/api/order` route locally, build first and then run:

```bash
npm run build
npm run preview
```

For local order-email testing, create `.dev.vars` in the project root (never commit it):

```dotenv
RESEND_API_KEY=your_resend_api_key
ORDER_FROM_EMAIL=orders@your-verified-domain
ADMIN_ORDER_EMAIL=info@alpix.si
```

## Connect the GitHub repository to Cloudflare Workers Builds

1. In Cloudflare, open **Workers & Pages → Create → Workers Builds** (or the existing Worker's Builds settings) and connect the GitHub repository.
2. Set the build command to `npm run build`.
3. Set the deploy command to `npx wrangler deploy`.
4. Keep the output directory as configured in `wrangler.jsonc` (`./dist`).
5. Deploy the repository to a preview `workers.dev` URL before changing the production domain.

If Cloudflare's project setup asks for a framework preset, choose Astro or configure the commands above manually.

## Configure order email secrets

In the Cloudflare dashboard, open the Worker's **Settings → Variables and Secrets** and add these as secrets/variables:

- `RESEND_API_KEY` — secret; API key from Resend.
- `ORDER_FROM_EMAIL` — sender address on a domain verified in Resend.
- `ADMIN_ORDER_EMAIL` — `info@alpix.si`.

Do not commit API keys or `.dev.vars` to GitHub. After adding secrets, redeploy and submit a test order. The endpoint sends an admin notification and customer confirmation email.

The order form currently collects an order request by email only. It does not charge customers, store orders in a database, calculate shipping, or reserve stock. Payment and database features remain a later phase.

## Cloudflare custom domain

First test the deployment on its `workers.dev` preview URL. Then add `alpix.si` as a custom domain to the Worker in Cloudflare. Do not remove the existing Vercel deployment until the Cloudflare version and domain routing have been verified.

## Important

- `worker.js` routes `/api/order` to the Cloudflare Worker and serves all other requests from the built `dist/` assets.
- `wrangler.jsonc` sets `run_worker_first` for `/api/*`, so the static asset fallback does not swallow the order endpoint.
- No secrets are included in this archive.
