# ALPIX version history

## 1.1.6 — Cloudflare build fix
- Fixed Cloudflare build failure: `wrangler.jsonc` `compatibility_date` was set to a future date (platform rejects this); pinned to a stable past date and added the `nodejs_compat` compatibility flag.
- Pinned `engines.node` in `package.json` and added `.nvmrc` so Cloudflare's build image uses a known-good Node version.
- Tightened dependency ranges (`astro`, `@astrojs/sitemap`, `wrangler`) from `^` to `~` to avoid unreviewed major/minor bumps breaking the build; documented committing `package-lock.json` for reproducible installs.
- Hardened `worker.js`: added security response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) on both the API and static asset responses, and rejected non-JSON `/api/order` request bodies before parsing.

## 1.1.4
- Added 60 optimized local gallery photographs, 30 from Dejan and 30 from Simon.
- Organized photos into the existing gallery categories using the source folder labels.
- Replaced the header/footer logo asset with the supplied white ALPIX logo.
- Removed the thin border below the main navigation.
- Updated homepage slides to use local photographs without visible location captions.

## 1.1.3
- Homepage transparent gradient and calendar ordering updates.


## Version 1.1.5 — Cloudflare

- Added Cloudflare Workers static asset hosting and Worker-backed `/api/order` email endpoint.
- Replaced the Vercel-only API function and deployment configuration.
- Added Cloudflare Workers Builds and secret configuration instructions.
- Homepage slideshow now uses only the eight photos supplied in the accompanying photo ZIP.
- Added the supplied 2027 calendar cover as a JPEG (quality 30) on the calendar overview and order page.
