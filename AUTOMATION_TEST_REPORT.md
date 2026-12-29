# Automation Test Report

Latest frontend regression: **33 test files, 228 tests passed** after the button semantics audit. The current backend regression run also passed **325 tests** with one existing pytest-asyncio deprecation warning. Production TypeScript build, ESLint, brand consistency, tracked-secret scan, documentation artifact gate and initial bundle budget passed. Brand raster dimensions were verified at 16, 32, 48, 192 and 512px. Live Oracle API contracts, role isolation, ranked resume search and protected range preview were previously verified. No new claim is made here for tests not rerun in this execution pass.

Dependency hygiene: `npm audit --audit-level=high` found 0 vulnerabilities and `pip-audit -r backend/requirements-dev.txt` reported no known vulnerabilities.
