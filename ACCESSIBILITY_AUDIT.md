# Accessibility Audit

Implemented: semantic headings, labels, skip navigation, visible focus rings, live status regions, keyboard-friendly controls, responsive touch sizing and table labels on mobile. Automated component tests cover key accessible labels. Full WCAG 2.2 AA conformance is **NOT CLAIMED** until axe scans, zoom/text scaling, reduced-motion and screen-reader checks are executed across the route matrix.

The live Lighthouse baseline identified and the source now fixes a missing login `<main>` landmark and one low-contrast login helper line. These fixes require deployment before live scores can be credited.
