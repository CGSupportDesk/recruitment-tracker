# truhyre Design System

## Tokens

The source of truth is `src/index.css` under `@theme`. Brand red is the primary action and identity signal. Supporting colours are intentionally role-based: sky/cyan for information, teal/lime for positive progress, amber for waiting or warning, violet for insight and coral/rose for attention. Ink, muted, panel, canvas and border tokens define the neutral foundation. Use the shared tokens and `colour-wash-*` classes instead of one-off gradients.

The current visual palette is:

- Primary: red `brand-500` through `brand-900`.
- Supporting: coral, teal, sky, amber, violet, cyan and lime.
- Surfaces: each supporting accent has a soft background and border token for readable cards and badges.
- Data visualisation: `src/lib/theme.ts` exports `chartPalette`; charts should use this sequence so red leads while adjacent series remain distinct.

## Typography

The shared font stack is Montserrat, Inter and system sans-serif. Headings use semibold weight with tight tracking; labels use compact uppercase tracking; body copy uses readable line-height and muted contrast for supporting text.

## Components

Shared classes include `glass-panel`, `btn-primary`, `btn-secondary`, `field`, `brand-gradient`, responsive table cards, status badges, accessible focus rings and branded icon tiles. Lucide is the single icon language.

## Accessibility

Interactive controls use visible focus styles, labels, semantic headings, live regions for loading/error states, skip navigation and responsive touch targets. Contrast should be checked with axe and browser inspection before release.
