# Performance Test Report

Bundle-size checks, indexed search/load tests and browser smoke evidence exist in the repository and backend test suite. Resume processing is background-based and search is PostgreSQL-indexed. Formal Lighthouse scoring at every requested viewport, long-duration soak, spike/load and production capacity test are **NOT EXECUTED**. Storage capacity remains an operational blocker.

## Lighthouse baseline

The live internal shell baseline measured Lighthouse Performance **69**, Accessibility **92**, Best Practices **100**, SEO **91**. FCP was 0.9s, LCP 2.7s, TBT 1,830ms and CLS 0. After the landmark/contrast/robots fixes, the production recheck measured desktop Performance **97**, Accessibility **100**, Best Practices **100**, SEO **100** with FCP 0.9s, LCP 2.6s, TBT 0ms and CLS 0. Mobile performance samples measured **82** before the preload change and **76/77** after it. The final clean-profile mobile run measured Performance **93**, FCP **2.5s**, LCP **2.7s**, TBT **30ms**, CLS **0**, with 9 requests and 111,042 bytes transferred. Its trace contained only the shell, React/runtime, CSS, manifest, readiness and brand assets; no chart bundle was requested. The chart-vendor module preload is absent from the generated login HTML, the chart-heavy Admin dashboard is nested-lazy-loaded, and the latest build removes the shared chart chunk from the entry graph entirely (initial JS remains within the 100KB budget). The Oracle bootstrap renders unauthenticated login without waiting for readiness. Careers Lighthouse remains blocked by the host returning HTTP 403 to the automated Lighthouse user agent.

## 2026-12-29 — Chart entry-graph correction

Removed the shared Recharts manual chunk and disabled Vite's legacy module-preload polyfill. The generated entry no longer imports the chart chunk; chart dependencies remain with the lazy dashboard route. Verification: production build passed, initial entry `52,954` bytes, `check:bundle` passed, and the full frontend suite passed `33` files / `229` tests. A post-deploy mobile rerun is still required before claiming a production mobile score for this change.

Live deployment parity was subsequently verified: the hosted entry is 52,954 bytes and contains no chart import or chart module preload. Authenticated Chrome smoke passed 11 Admin routes, 3 mobile route checks, 2 role guards and Careers loading with zero console/page errors. The final clean-profile mobile Lighthouse run passed the 90-point performance target at 93.
## 2026-12-30 — Document-processing route split

Moved `pdfjs-dist` out of the shared vendor chunk into a Resume Database route chunk. The production build now reports a 376KB shared vendor chunk and a 443KB PDF chunk, with the initial entry still 53.9KB. The bundle gate now asserts that PDF, document-conversion and chart chunks are not module-preloaded on the unauthenticated entry path; build, bundle and lint checks passed.

PDF.js is now dynamically imported only when an HR user opens a preview, rather than when the Resume Database route is loaded. The focused Resume Database regression passed 20/20, including the deferred-load assertion and authenticated preview contract.

## 2026-12-30 — Bounded workspace bootstrap

The Oracle compatibility bootstrap now caps clients, roles and legacy candidate rows at 500 by default (1,000 maximum) and computes exact per-client role/application totals with grouped PostgreSQL queries. The Clients page consumes these rollups so bounded transport does not create inaccurate totals. Focused backend and Clients UI regressions passed; the full release gate is the release-level verification for this change.

## 2026-12-30 — Post-rollout search benchmark

The read-only authenticated benchmark was rerun after the guarded Oracle rollout. At concurrency 4, the first ranked `engineer` burst returned 20/20 HTTP 200 with median 348.7ms and p95 2,749.0ms; an immediate repeat returned 20/20 with median 239.3ms and p95 368.4ms. The no-query burst returned 20/20 with median 238.3ms and p95 520.9ms. A follow-up ranked run at concurrency 2 returned 20/20 with median 238.0ms and p95 266.7ms. Search correctness is intact; the cold-start variance remains open and no data mutation or capacity change was made.

## 2026-12-30 — Fresh public search benchmark

The current read-only authenticated benchmark returned 20/20 HTTP 200 for ranked `engineer` search at concurrency 4, with minimum 223.5ms, median 244.2ms, p95 6,379.0ms and maximum 6,380.6ms. The paired default no-query burst returned 20/20 HTTP 200 with minimum 205.6ms, median 223.3ms, p95 259.4ms and maximum 261.6ms. The single ranked outlier preserves the documented cold/concurrent variance; no query, schema, capacity or production data change was made.

## 2026-12-30 — Server-Timing layer isolation

A follow-up concurrency-4 ranked burst returned 20/20 HTTP 200 with wall times from 212.8ms to 331.9ms, while the API `Server-Timing` application durations ranged from 3.6ms to 51.3ms. This isolates the observed latency variance primarily to the public connection/edge path rather than PostgreSQL or API execution in this sample. No production setting or data was changed.
