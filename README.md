# H.K. Tuition website

Mobile-first static website for H.K. Tuition in Vatva, Ahmedabad.

## Project files

- `index.html` contains the main page, course and FAQ structured data, and the demo inquiry form.
- `privacy-dpdp.html` contains the privacy and consent notice.
- `assets/css/style.css` contains responsive dark-default/light-toggle themes, the enlarged hero portrait layout, layered CSS depth effects, and the NAND Lab signature CTA.
- `assets/js/hero-particles.js` renders the custom WebGL depth field (90 mobile / 220 desktop particles, DPR capped at 2, with visibility and reduced-motion fallbacks).
- `assets/js/main.js` handles course filters, theme preference, keyboard/swipe photo lightbox, contact analytics events, and consent-based WhatsApp inquiry flow.
- `assets/images/` contains the logo, educator portraits, gallery photos, and hero portrait.
- `assets/raw-photos/README.md` lists the client source photos to add before completing the 23-photo gallery and replacing the current hero portrait with `IMG-20261207-WA0053.jpg`.

## Preview

Serve the project root with any static web server, or open `index.html` directly in a browser. Local CSS, scripts, images, and privacy links use relative paths for direct-file preview. The map embed and analytics loader use approved Google endpoints. The GA4 measurement ID is a placeholder (`G-XXXXXXXXXX`) until the production ID is supplied.

## Staging indexing

The site currently remains `noindex, nofollow` in the page metadata, `robots.txt`, and the Vercel `X-Robots-Tag` response header. Keep staging blocked until the separate go-live approval is complete.
