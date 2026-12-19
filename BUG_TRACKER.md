# truhyre Bug Tracker

| ID | Severity | Status | Area | Description | Next action |
|---|---|---|---|---|---|
| BUG-001 | High | Mitigated | Privacy | Legacy Vercel career upload could store resumes as publicly readable Blob objects. | POST/upload route now returns 410; verify Oracle private preview before production. |
| BUG-002 | High | Open | Architecture | Vercel/Neon and Oracle/PostgreSQL are not yet a single authoritative data plane. | Select and implement one source of truth. |
| BUG-003 | Medium | Resolved | UX/RBAC | Sidebar and dashboard were mostly shared rather than role-specific. | Role-specific navigation and dashboard surfaces are now implemented. |
| BUG-004 | Medium | Open | QA | No browser E2E or authorization regression suite is committed. | Add Playwright/API tests. |
| BUG-005 | High | Resolved | Authorization | Oracle candidate intelligence endpoints did not scope HR Executive access to owned/assigned candidates. | Added owner field, visibility predicate and related-resource guards; add integration regression tests. |
| BUG-006 | High | Open | Authorization | Oracle has no authoritative staff-account registry, so HR Lead task assignees cannot yet be validated against HR roles. | Resolve identity source during data-plane cutover. |
| BUG-007 | Medium | Resolved | Privacy/UX | Resume Database lacked a private in-app PDF preview. | Added authenticated bearer fetch and local PDF.js rendering with page controls. |
| BUG-008 | Medium | Resolved | Search/UX | Oracle resume search returned a maximum of 100 results without pagination or profile editing. | Added page/page_size API controls and an authenticated HR profile editor. |
