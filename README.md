# Happiness — עוגות בנטו מעוצבות

A single-page website for **Happiness**, a custom bento cake bakery based in Beer Sheva, Israel.

Live site: [https://see-137.github.io/happiness-bakery/](https://see-137.github.io/happiness-bakery/)

## Tech stack

- Plain HTML, CSS and JavaScript. No framework, no build step.
- Deployed by GitHub Pages straight from the `master` branch root (no Actions workflow).
- Self-hosted fonts in `fonts/` (SIL Open Font License, licence texts alongside):
  Frank Ruhl Libre (headings) and Assistant (body), subset to Hebrew + basic Latin.
- No tracking, no cookies, no third-party requests. A strict `Content-Security-Policy` meta tag
  (`default-src 'none'`, `connect-src 'none'`, `form-action 'none'`) allows only this site's own files,
  so there are no inline scripts or `style` attributes.

## Files

- `index.html`, `404.html`: the pages (Hebrew, right-to-left).
- `css/site.css`: design tokens (colours with measured contrast in the header comment), layout, motion.
- `js/site.js`: the phone order bar and the gallery lightbox.
- `images/gallery/cake-N.png`: the original photos. `cake-N-hq.webp` and `cake-N-480.webp` are
  generated from them (same pixels or smaller, never enlarged).
- `images/social-preview-2026-11.jpg`: the 1200x630 link preview.

## Local development

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/`. (`404.html` uses `/happiness-bakery/...` paths, as on the live site.)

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
