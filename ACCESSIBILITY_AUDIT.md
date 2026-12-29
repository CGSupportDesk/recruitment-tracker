# Accessibility Audit

Implemented: semantic headings, labels, skip navigation, visible focus rings, live status regions, keyboard-friendly controls, responsive touch sizing and table labels on mobile. Automated component tests cover key accessible labels. Full WCAG 2.2 AA conformance is **NOT CLAIMED** until axe scans, zoom/text scaling, reduced-motion and screen-reader checks are executed across the route matrix.

The live Lighthouse baseline identified and the source fixed a missing login `<main>` landmark and one low-contrast login helper line. A live axe-core 4.14.1 scan of the deployed Vercel internal login found **0 WCAG 2 A/AA violations**. The same scan found one Careers contrast violation on the separately hosted Hostinger copy (`text-slate-500` at 4.36:1); the source has been corrected to `text-slate-600`, but Hostinger is still serving its older static archive and requires republication. Full WCAG 2.2 AA conformance is **NOT CLAIMED** until the Hostinger copy is republished and axe scans, zoom/text scaling, reduced-motion and screen-reader checks are executed across the route matrix.

## Live axe evidence — 2026-12-29

- Vercel internal login: PASS, 0 violations.
- Hostinger Careers portal: FAIL, 1 color-contrast violation on the stale deployed copy; source fix is committed and Vercel is updated, Hostinger publication remains outstanding.
- Tool: axe-core 4.14.1 with Chrome 159, WCAG 2A/2AA tags, 3-second post-load delay.
