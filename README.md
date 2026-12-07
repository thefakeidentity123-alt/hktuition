# H.K. Tuition — 3D Interactive Hardcover Book Website (v2.0)

**Staging URL:** `https://hktuition.vercel.app`  
**Priority Hierarchy:** `#1 SEO/AIO & Core Web Vitals` → `#2 OWASP Security & DPDP` → `#3 3D Interactive Book Experience`

## What Makes This Unique
- **Desktop (`>= 960px`):** A pinned 3D Hardcover Academic Book (`perspective: 2400px`, CSS `preserve-3d` + GSAP ScrollTrigger) that stays centered on screen while scrolling smoothly flips pages from Front Cover → Batch Finder & Courses → Commerce/Arts & Teachers → Polaroid Scrapbook Gallery → FAQs → Google Map & Demo Form.
- **Mobile (`< 960px`):** Clean single-page notebook cards with realistic book-binding edge, chapter jump tabs, and sticky Call/WhatsApp bar (zero squished text).
- **Zero Heavy `.glb` Bloat:** Pure CSS 3D + pinned GSAP 3.12.5 ScrollTrigger = 60fps smooth motion + fast LCP.
- **100% Crawlable SEO:** Every heading, course, FAQ, and JSON-LD schema lives in semantic HTML DOM.

## Quick Setup
1. **Add GA4 ID:** Replace `G-XXXXXXXXXX` in `index.html` and `assets/js/main.js`.
2. **Deploy to Vercel:** Push this folder to GitHub (`hktuition`) → Import in [Vercel](https://vercel.com/new) → Framework Preset: `Other` → Deploy.
3. **Door-2 Go-Live:** Remove `X-Robots-Tag: noindex, nofollow` in `vercel.json`, switch `<meta name="robots">` in `index.html` to `index, follow`, and change `robots.txt` to `Allow: /`.
