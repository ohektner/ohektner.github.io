# Owen Hektner — Portfolio

Personal site. Live at [ohektner.github.io](https://ohektner.github.io). Moved from ohek54/Portfolio in October 2026;
the old address forwards here from the `ohek54/ohek54.github.io` repo.

## Stack

- `index.html` (markup + CSS) and `main.js` (behaviour): plain HTML, CSS and JavaScript. No framework, no build step.
- Hosted on GitHub Pages (deploys from `main` about a minute after a push).
- Font: Onest (SIL Open Font License), self-hosted in `fonts/`.
- Motion libraries, self-hosted in `vendor/` (no third-party requests): GSAP 3.12.5 + ScrollTrigger, Lenis 1.1.13 smooth scroll.
  They load just after the page first paints; every animated state sits behind a `.motion` class the script adds,
  so without them (or with reduced motion on) the page is complete and still.
- Hero: a WebGL2 "aurora" shader that brightens softly under the cursor. Skipped on software rendering (no GPU) and
  replaced by the CSS gradient behind it.
- Intro: a short curtain on the first visit per session, desktop only.
- "How an AI project ran": a line draws down the page and each step lights up when it arrives (desktop); a plain list on phones.
- Projects: five cards on a 3D ring (desktop, 720px+ tall). The page scrolls normally; resting the mouse on the cards
  lets one scroll gesture turn the ring one project. Drag and Previous/Next also turn it. Phones get a plain list.
- Touch Dirt AZ "how it's built" write-up opens in a native `<dialog>`.

## Structure

```
index.html            # the whole site
favicon.svg
fonts/onest-latin.woff2
media/
  Owen_Hektner_Resume.pdf      # made with career-ops (output/cv-owen-hektner-general-*.pdf)
  og-image.jpg                 # link preview, 1200x630
  portrait-2026*.webp
  touch-dirt-home*.webp, touch-dirt-phone*.webp, touch-dirt-logo.webp
  cork-barrel-dashboard*.webp, nba-dashboard*.webp
  trainer-site*.webp            # demo trainer site (demo-hoopswd.pages.dev), desktop + phone
main.js
vendor/gsap.min.js, vendor/ScrollTrigger.min.js, vendor/lenis.min.js
```

Images come in two sizes (`-480`, `-720`, etc. for phones and 1x screens); `srcset` picks the right one.
The older files in `media/` (healthcare-*, liquor-*, nba-1/2, portrait.jpg) are no longer used by the page.

## Updating

Edit `index.html` or swap files in `media/`, then:

```bash
git add .
git commit -m "your message"
git push
```

## Checks run before the 2026-10 redesign shipped

- axe (WCAG 2.2 AA) at desktop and phone width: 0 issues
- Lighthouse (local): mobile performance 99, desktop 100; best practices 100; SEO 100.
  Accessibility reads 96 only because Lighthouse doesn't scroll, so it sees below-the-fold text
  in its faded "waiting to reveal" state. Once scrolled, contrast is full.
- No horizontal scroll at 390, 820 or 1440 px; all images and links resolve.
