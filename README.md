# Happiness — עוגות בנטו מעוצבות

A single-page website for **Happiness**, a custom bento cake bakery based in Beer Sheva, Israel.

Live site: [https://happiness-bakery-ayo.pages.dev/](https://happiness-bakery-ayo.pages.dev/)

## Tech stack

- Plain HTML, CSS and JavaScript. No framework, no build step.
- Hosted on Cloudflare Pages (project `happiness-bakery`, direct upload). GitHub Pages is switched off for this repo (2026-11-22), so a push to `master` deploys nothing by itself: copy the site files (`index.html`, `404.html`, `manifest.json`, `robots.txt`, `sitemap.xml`, `css/`, `js/` including `js/vendor/`, `fonts/`, `images/`) into a clean folder and run `npx wrangler pages deploy <folder> --project-name happiness-bakery --branch main`.
  Deploy an export of a commit, not the working folder, preview first:
  `git -c core.autocrlf=false archive <sha> index.html 404.html manifest.json robots.txt sitemap.xml css js fonts images | tar -x -C <folder>`,
  then `npx wrangler pages deploy <folder> --project-name happiness-bakery --branch preview-v4`, check the preview URL,
  and repeat with `--branch main`. Run wrangler with input closed (`< /dev/null`), its output sent to a log file and a
  time limit: on 2026-11-29 one deploy hung for over five minutes with nothing printed and had created nothing.
  Then compare the live files with the commit (Cloudflare redirects `/index.html` to `/`, so fetch `/`).
- Self-hosted fonts in `fonts/` (SIL Open Font License, licence texts alongside):
  Frank Ruhl Libre (headings) and Assistant (body), subset to Hebrew + basic Latin.
- No tracking, no cookies, no third-party requests. A strict `Content-Security-Policy` meta tag
  (`default-src 'none'`, `form-action 'none'`, and a `connect-src` limited to the site's own `robots.txt` so Lighthouse's SEO audit can read it) allows only this site's own files,
  so there are no inline executable scripts or `style` attributes (the JSON-LD block is data, not code). three.js is self-hosted in `js/vendor/` (v0.184.0, MIT, licence alongside) for the same reason.

## Files

- `index.html`, `404.html`: the pages (Hebrew, right-to-left).
- `css/site.css`: design tokens (colours with measured contrast in the header comment), layout, motion.
- `js/site.js`: WhatsApp links, the order builder, the phone order bar and the hero's pointer lean. No libraries.
- `js/cake3d.js`: the `<happiness-cake-3d>` element, the cut cake in the order builder.
- `js/vendor/three.module.min.js`, `three.core.min.js`: three.js, fetched only when the builder nears the screen.
- `images/gallery/cake-N.png`: the original photos. `cake-N-hq.webp` and `cake-N-480.webp` are
  generated from them (same pixels or smaller, never enlarged). Only `cake-3.png` is referenced directly
  (JSON-LD and the link-preview template).
- Deployed but no longer referenced by any page (kept until the owner agrees to remove them):
  `images/logo.jpg`, `images/og-cover.jpg`, `images/favicon.ico`, `images/apple-touch-icon.png`,
  `images/social-preview-2026-11.jpg` and the five `images/gallery/cake-N.webp` files (no suffix).
- `images/social-preview-2026-11b.jpg`: the 1200x630 link preview, rendered from `tools/social-preview/template.html`.
- `images/brand/`: the logo ("the Arch") as outline-only SVG: `mark.svg`, `lockup.svg` and their reversed
  versions for dark backgrounds, `tile.svg` (the mark on blush, for square and round crops) and
  `profile-1080.png` for profile pictures and `lockup.png` as a ready-made raster of the lockup. `images/icon.svg`, `favicon-arch.ico`, `apple-touch-icon-arch.png`,
  `icon-192.png` and `icon-512.png` are the tab and home-screen icons.

## Logo

The mark is the arch that frames every cake on the site, a serif H and a rose cherry on top. Colours and type are
the site's own (plum `#2E1A26`, rose `#9C4F6E`, Frank Ruhl Libre, Assistant for the Hebrew line).

- Rebuild the SVG files with `python -B tools/brand/build-logo.py` (needs `fonttools` and `brotli`). It converts the
  letters to outlines from the fonts in `fonts/`, so the files render anywhere without a font.
- The PNG and ICO sizes are headless-Chrome screenshots of `tile.svg` and `icon.svg` scaled up to 1080 px and
  1024 px (in a page, as an `<img>` at that width), then scaled down with ffmpeg. The ICO holds 16 and 32 px.
- `index.html` uses the mark through the sprite (`<symbol id="i-mark">`); `404.html` carries the same paths inline
  in its own `<svg class="brand__mark">`. If the mark changes, copy the new markup from
  `images/brand/mark-symbol.txt` into both.
- Keep clear space of at least the cherry's width around the mark, and do not recolour it outside the two
  versions provided.

## Order builder

The form in `#build` (size, flavour, filling, pickup date, optional inscription, design idea) is plain radio buttons
and inputs. `js/site.js` turns the choices into one WhatsApp message (`buildMessage`, a pure function) and puts it in
the send button's link; nothing is sent anywhere else. A pickup date sooner than three days is allowed and marked
as short notice in the message. Prices are not shown: they are agreed in the chat.

The 3D cake shows what the form says and nothing more: the cut face takes the sponge and filling colours, the
height follows the size, and the top carries the inscription. It is a stand-in, not the customer's design, and the
page says so.

- It draws on demand. After a short opening turn it stops; a frame is rendered only while something changes
  (a choice, a drag, the turn buttons). There is no continuous motion, so there is nothing to pause.
- The photo inside the element is the poster. It stays if WebGL is missing, three.js does not arrive within 12 s,
  the browser is in data-saver mode, or JavaScript is off. The form and the WhatsApp link work either way.
- Dragging has a button equivalent (the two turn buttons). Under `prefers-reduced-motion` changes apply at once.

## Motion

- The hero heading and photo rise once on load (transform only, text never fades), the gallery photos rise as they
  scroll in where the browser has scroll timelines, and the hero photo leans toward a mouse pointer.
- Under `prefers-reduced-motion` nothing animates.

## Local development

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/`. (`404.html` uses root paths, as on the live site, so open it through a server, not as a file.)

## Updating content

- **Contact details:** search `index.html` for `7842532` and `784-2532` (WhatsApp links, the `tel:` link, the displayed `050-7842532` and the JSON-LD `+972-50-784-2532`) and for `instagram.com`, and update `PHONE` at the top of `js/site.js`.
- **Gallery:** add the photo to `images/gallery/`, make the two WebP sizes, and copy one `<li class="work">`
  block in `index.html` (set `width`/`height`, the `alt` text and the `data-wa` message). The crop inside the arch
  is set per photo in `css/site.css` (`.work--classic img`, `.work--black img`, `.work--leaves img`, `.work--bday img`).
- **Sizes, flavours, fillings:** edit the radio inputs in `#build`. A flavour's `data-color` is the colour the 3D
  cake uses; a size's `data-name`, `data-cm` and `data-serves` go into the message.
- **Testimonials and FAQ:** edit the `<figure class="quote">` and `<details class="qa">` blocks in `index.html`.

## Social preview

`tools/social-preview/template.html` is the source of the preview image. To re-render it:

```bash
chrome --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 \
  --screenshot=og.png tools/social-preview/template.html
```

Convert the PNG to JPEG and save it under a **new filename** (platforms cache previews by URL), then update
`og:image`, `twitter:image` and the JSON-LD `image` in `index.html`.
