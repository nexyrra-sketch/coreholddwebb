# Corehold — corehold.systems

The marketing site for Corehold, a Dubai studio for businesses that would rather
own the system they run on than rent it.

Built the way the studio pitches: **no website builder, no CMS subscription, no
third-party requests, no tracking.** Static files. You own all of it.

## Structure

```
index.html              The one-page experience (EN). Arabic edition planned at /ar/.
css/main.css            All styling. Sectioned table of contents at the top.
js/main.js              Motion & interaction (commented by chapter).
js/vendor/              GSAP + ScrollTrigger + Lenis, pinned local copies.
assets/fonts/           Fraunces (variable, opsz+wght) & Spline Sans Mono — self-hosted woff2.
assets/favicon.svg      The mark.
assets/og.png           Social share card (1200×630).
tools/shoot.js          QA harness: scrolls the page headless, screenshots, flags
                        console errors and horizontal overflow. `node tools/shoot.js /tmp/shots`
```

## Deploying

Any static host works — no build step exists on purpose.

**Vercel:** import the GitHub repo at vercel.com/new, set Framework Preset to
"Other", leave Build Command and Output Directory empty, deploy. Then add the
custom domain `corehold.systems` (and `www.corehold.systems`) under
Project → Settings → Domains and point the DNS records Vercel shows you.
The site lands at `/`, the digital business card at `/card/`.

## Conventions

- Motion belongs to one of four families: drafting (lines draw), printing
  (text arrives like an impression), stamping (oxide moments), settling
  (hover presses). Anything outside those families gets cut.
- `prefers-reduced-motion` and no-JS both get the fully composed static page.
- Colors and type ramp live as custom properties at the top of `main.css`.
- The contact email is `problem@corehold.systems`; WhatsApp is `+971 50 395 3988`.

Deed No. CH-2026-001 · © 2026 Corehold. Owned, not rented.
