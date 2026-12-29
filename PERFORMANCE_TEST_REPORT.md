# Performance Test Report

Bundle-size checks, indexed search/load tests and browser smoke evidence exist in the repository and backend test suite. Resume processing is background-based and search is PostgreSQL-indexed. Formal Lighthouse scoring at every requested viewport, long-duration soak, spike/load and production capacity test are **NOT EXECUTED**. Storage capacity remains an operational blocker.

## Lighthouse baseline

The live internal shell baseline measured Lighthouse Performance **69**, Accessibility **92**, Best Practices **100**, SEO **91**. FCP was 0.9s, LCP 2.7s, TBT 1,830ms and CLS 0. After the landmark/contrast/robots fixes, the production recheck measured desktop Performance **97**, Accessibility **100**, Best Practices **100**, SEO **100** with FCP 0.9s, LCP 2.6s, TBT 0ms and CLS 0. Mobile performance samples measured **82** before the preload change and **76/77** after it (FCP 3.3s, LCP 4.3–4.4s, TBT 40–70ms, CLS 0). The chart-vendor module preload is now absent from the live login HTML, and the chart-heavy Admin dashboard is now nested-lazy-loaded so charts do not enter the base login graph. The Oracle bootstrap now renders unauthenticated login without waiting for readiness; mobile Lighthouse must be rerun after this deployment. Careers Lighthouse was blocked by the host returning HTTP 403 to the automated Lighthouse user agent.
