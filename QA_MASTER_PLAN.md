# QA Master Plan

QA follows risk-based coverage rather than artificial duplication. Critical paths are authentication, role isolation, candidate/resume access, attendance approvals, submissions, user management and public applications. Tests must use synthetic or isolated data and never mutate production data during security or load testing.

## Status vocabulary

`PASS`, `FAIL`, `BLOCKED`, `SKIPPED`, `NOT APPLICABLE`, `NOT EXECUTED`. Formal UAT/beta is only recorded after authorised representative users execute it.

## Gates

Build, lint, frontend regression, backend regression, authorization, secrets scan, API smoke, responsive smoke and accessibility smoke must pass for a release candidate. Storage, backup restoration and infrastructure gates remain operationally dependent.
