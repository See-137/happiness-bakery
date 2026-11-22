# Happiness — עוגות בנטו מעוצבות

A single-page website for **Happiness**, a custom bento cake bakery based in Beer Sheva, Israel.

Live site: [https://happiness-bakery-ayo.pages.dev/](https://happiness-bakery-ayo.pages.dev/)

## Tech stack

- Plain HTML, CSS and JavaScript. No framework, no build step.
- Hosted on Cloudflare Pages (project `happiness-bakery`, direct upload). GitHub Pages is switched off for this repo (2026-11-22), so a push to `master` deploys nothing by itself: copy the site files (`index.html`, `404.html`, `manifest.json`, `robots.txt`, `sitemap.xml`, `css/`, `js/`, `fonts/`, `images/`) into a clean folder and run `npx wrangler pages deploy <folder> --project-name happiness-bakery --branch main`.
- Self-hosted fonts in `fonts/` (SIL Open Font License, licence texts alongside):
  Frank Ruhl Libre (headings) and Assistant (body), subset to Hebrew + basic Latin.
- No tracking, no cookies, no third-party requests. A strict `Content-Security-Policy` meta tag
  (`default-src 'none'`, `form-action 'none'`, and a `connect-src` limited to the site's own `robots.txt` so Lighthouse's SEO audit can read it) allows only this site's own files,
  so there are no inline scripts or `style` attributes.

## Files

- `index.html`, `404.html`: the pages (Hebrew, right-to-left).
- `css/site.css`: design tokens (colours with measured contrast in the header comment), layout, motion.
- `js/site.js`: the phone order bar, the gallery display case, pointer tilt and the lightbox. No libraries.
- `images/gallery/cake-N.png`: the original photos. `cake-N-hq.webp` and `cake-N-480.webp` are
  generated from them (same pixels or smaller, never enlarged).
- `images/social-preview-2026-11.jpg`: the 1200x630 link preview.

## Motion

- **Display case (gallery):** with motion allowed, `.vit` is a tall scroll track and `.vit__stage` pins inside it
  while the five photos turn past in CSS 3D. One number drives it: `--p` (0 to 4, the photo in front), animated by
  a CSS scroll timeline (`animation-timeline`) where the browser has one, written by `js/site.js` on scroll where
  it does not. Buttons, swipes and keyboard focus all scroll the page to a photo's position; the page's own
  scrolling is never intercepted. Each photo rests flat, uncropped and at its natural proportions.
- **Elsewhere:** scroll-driven reveals (transform and clip only, text never fades), a reading-progress hairline,
  piped edges that slide as they pass, a photo that leans toward the pointer, and a lightbox that grows out of
  the tapped photo (View Transitions API).
- **Still layout:** under `prefers-reduced-motion`, without JavaScript, or on a screen under 540px high, the
  gallery is a plain photo grid and nothing animates.

## Local development

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/`. (`404.html` uses root paths, as on the live site, so open it through a server, not as a file.)

## Updating content

- **Contact details:** search `index.html` for `0507842532` (phone and WhatsApp) and for `instagram.com`.
  The same phone number also appears in the JSON-LD block in `<head>`.
- **Gallery:** add the photo to `images/gallery/`, make the two WebP sizes, and copy one `<li class="shot">`
  block in `index.html` (set `width`/`height`, `data-w`/`data-h` and the `alt` text).
- **Testimonials:** edit the `<figure class="quote">` blocks in `index.html`.

## Social preview

`tools/social-preview/template.html` is the source of the preview image. To re-render it:

```bash
chrome --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 \
  --screenshot=og.png tools/social-preview/template.html
```

Convert the PNG to JPEG and save it under a **new filename** (platforms cache previews by URL), then update
`og:image`, `twitter:image` and the JSON-LD `image` in `index.html`.
