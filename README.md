# Happiness — עוגות בנטו מעוצבות

A single-page website for **Happiness**, a custom bento cake bakery based in Beer Sheva, Israel.

Live site: [https://see-137.github.io/happiness-bakery/](https://see-137.github.io/happiness-bakery/)

## Tech Stack

- Vanilla HTML, CSS, JavaScript (no frameworks, no build tools)
- Google Fonts: Heebo + Playfair Display
- Deployed via GitHub Pages from the `master` branch

## Features

- Responsive design with RTL (Hebrew) support
- Glass-card UI with `backdrop-filter`
- Image lightbox with keyboard and touch navigation
- Scroll-triggered animations with `IntersectionObserver`
- Floating WhatsApp CTA button
- `prefers-reduced-motion` media query support

## Local Development

Simply open `index.html` in a browser, or use any local HTTP server:

```bash
# Python
python -m http.server 8000

# Node.js
npx serve .
```

## Updating Content

- **Gallery images:** Replace files in `images/gallery/`. Recommended: WebP format, max 800px wide.
- **Testimonials:** Edit the `.testimonial-card` blocks in `index.html`.
- **Contact info:** Search for `0507842532` in `index.html` to find all phone/WhatsApp references.

## TODO

- [ ] Convert gallery PNGs to WebP (currently 2.85MB total — target <500KB with WebP + compression)
- [ ] Add `<picture>` elements with WebP source and PNG fallback
- [ ] Add Google Analytics or privacy-friendly analytics (Plausible, Umami)
- [ ] Link testimonials to actual Google Reviews page
