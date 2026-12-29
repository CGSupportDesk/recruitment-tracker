# Test Strategy

## Layers

1. Unit/component: Vitest and React Testing Library for deterministic UI and domain behavior.
2. API/service: pytest for schemas, middleware, authorization, search, extraction, storage, migrations and workers.
3. Integration: API contracts against isolated test data and migration checks.
4. E2E/manual: Playwright browser journeys at desktop/mobile viewports and supported engines.
5. Non-functional: axe/contrast checks, bundle checks, dependency/security scanning and controlled load tests.

## Required negative coverage

Unauthorized role access, duplicate records, malformed uploads, oversized files, expired sessions, rate limiting, failed dependencies, empty data, long/unicode input, concurrent updates and interrupted network requests must be exercised without weakening assertions.

The maintained case repository currently has 57 cases with explicit PASS, PARTIAL, NOT EXECUTED and BLOCKED states. `TEST_CASES.csv` now carries the complete execution schema for every row: unique ID, module/submodule, requirement reference, scenario, description, type, priority/severity, preconditions, data, steps, expected/actual result, status, environment, browser/device, automation status, execution date, defect reference, evidence and remarks. Its traceability matrix separately maps product, accessibility, security and performance acceptance gates, including the external evidence that remains open. It is deliberately proportionate to the current product surface; future modules must add cases by business rule and risk rather than by duplicating rows to reach an arbitrary count.
