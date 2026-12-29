# QA Master Plan

The complete local release gate is available as `npm run check:release`. It runs the existing brand, landmark, documentation, secret, frontend, lint, build, bundle, Python compilation, pinned-requirements dependency-audit, backend and infrastructure-safety checks in a fixed fail-fast order. Set `TRUHYRE_FULL_PY_AUDIT=1` to opt into the full Python dependency resolver; CI runs that full audit independently. Hosted checks requiring credentials or live cloud state remain separate and are never silently substituted by this local command.

QA follows risk-based coverage rather than artificial duplication. Critical paths are authentication, role isolation, candidate/resume access, attendance approvals, submissions, user management and public applications. Tests must use synthetic or isolated data and never mutate production data during security or load testing.

## Status vocabulary

`PASS`, `FAIL`, `BLOCKED`, `SKIPPED`, `NOT APPLICABLE`, `NOT EXECUTED`. Formal UAT/beta is only recorded after authorised representative users execute it.

## Gates

Build, lint, frontend regression, backend regression, authorization, secrets scan, API smoke, responsive smoke and accessibility smoke must pass for a release candidate. Storage, backup restoration and infrastructure gates remain operationally dependent.

## Current case inventory

`TEST_CASES.csv` contains 57 risk-based cases across authentication, authorization, security, resume intelligence, Careers, attendance, tasks, matching, submissions, placements, collaboration, UI, accessibility, performance, database recovery and compatibility. Current documented status is 50 PASS, 1 PARTIAL, 4 NOT EXECUTED and 2 BLOCKED. The unexecuted and blocked cases are intentionally visible; they are not counted as release-complete evidence.
