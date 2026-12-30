# Accessibility Audit

Implemented: semantic headings, labels, skip navigation, visible focus rings, live status regions, keyboard-friendly controls, responsive touch sizing and table labels on mobile. Automated component tests cover key accessible labels. Full WCAG 2.2 AA conformance is **NOT CLAIMED** until axe scans, zoom/text scaling, reduced-motion and screen-reader checks are executed across the route matrix.

The authenticated shell now moves focus to the `main` landmark after an internal pathname change, preserving a predictable reading position for keyboard and assistive-technology users. Notification and Team Chat triggers now expose their overlay relationships through `aria-controls`; notifications close on Escape and both overlays have programmatic names. Shared modals now focus their close control only when opening, so rerenders do not interrupt active form input. These behaviors are covered by the AppShell, TeamChat and Modal regression suites. The shared stylesheet also disables non-essential animation and transitions under `prefers-reduced-motion: reduce` while retaining focus and state feedback.

Shared recruitment data-load failures now use an assertive alert region, so assistive-technology users receive the failure and can reach the existing retry action without relying on visual changes.

The API bootstrap outage screen uses the same assertive alert semantics, covering the pre-authentication failure path as well as in-workspace data failures.

The public login, Careers, loading, API-outage and setup-required bootstrap screens now each expose a single, programmatically named semantic `main` landmark, keeping the page structure predictable before authentication and when configuration is incomplete. The authenticated shell names its primary landmark as `Main content` for consistent screen-reader navigation.

The live Lighthouse baseline identified and the source fixed a missing login `<main>` landmark and one low-contrast login helper line. A live axe-core 4.14.1 scan of the deployed Vercel internal login and the Hostinger Careers portal found **0 WCAG 2 A/AA violations** after the current Careers build was republished. Full WCAG 2.2 AA conformance is **NOT CLAIMED** until zoom/text scaling, reduced-motion and screen-reader checks are executed across the route matrix.

## Live reduced-motion spot check — 2026-12-30

- Public internal login shell in Playwright: `prefers-reduced-motion: reduce` matched, computed button transition/animation durations were `1e-05s`, one `main` landmark remained present, and no horizontal overflow was detected.
- Chromium page-scale spot check at `scale: 2` retained one `main` landmark, all three login controls and no horizontal overflow. This is a public-shell spot check only; the full authenticated route matrix remains open, so 200% zoom is still **NOT EXECUTED** as a complete release case.

## Live table-caption recheck — 2026-12-30

- Source commit `0ef1aa8` adds accessible captions to the affected tables. The later verified production release `3625652` is now live on `truhyre.theclosinggap.net`.
- Live Chrome verification passed: 11 authenticated routes, 3 mobile checks, 49 responsive checks, 2 role guards, 3 destructive-dialog checks and Careers, with zero console/page errors. The five affected tables now pass the caption/header-cell check.

## Live cross-browser lazy-route recheck — 2026-12-30

- WebKit initially exposed a lazy-module failure during the repeated 1024px responsive loop. The role dashboard's nested dashboard import and the Settings route import were promoted to eager core imports; the browser verifier was also hardened to wait for the route fallback to settle before navigating again.
- Production release `3625652` now passes the complete Chrome, Firefox and WebKit verifier matrix: 11 authenticated routes, 3 mobile checks, 49 responsive checks, 2 role guards, 3 destructive-dialog checks and Careers, with zero console/page errors in each browser.

## Live axe evidence — 2026-12-29

- Vercel internal login: PASS, 0 violations.
- Hostinger Careers portal: PASS, 0 violations after serving bundle `/assets/index-DNDwYbPW.js`.
- Tool: axe-core 4.14.1 with Chrome 159, WCAG 2A/2AA tags, 3-second post-load delay.
