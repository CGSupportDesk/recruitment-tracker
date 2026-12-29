# Performance Test Report

Bundle-size checks, indexed search/load tests and browser smoke evidence exist in the repository and backend test suite. Resume processing is background-based and search is PostgreSQL-indexed. Formal Lighthouse scoring at every requested viewport, long-duration soak, spike/load and production capacity test are **NOT EXECUTED**. Storage capacity remains an operational blocker.

## Lighthouse baseline

The live internal shell was measured with Lighthouse: Performance **69**, Accessibility **92**, Best Practices **100**, SEO **91**. FCP was 0.9s, LCP 2.7s, TBT 1,830ms and CLS 0. Careers Lighthouse was blocked by the host returning HTTP 403 to the automated Lighthouse user agent. The baseline led to source fixes for the login main landmark, low-contrast helper text and missing `robots.txt`; rerun after deployment.
