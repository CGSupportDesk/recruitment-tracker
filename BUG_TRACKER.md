# truhyre Bug Tracker

| ID | Severity | Status | Area | Description | Next action |
|---|---|---|---|---|---|
| BUG-001 | High | Mitigated | Privacy | Legacy Vercel career upload could store resumes as publicly readable Blob objects. | POST/upload route now returns 410; verify Oracle private preview before production. |
| BUG-002 | High | Open | Architecture | Vercel/Neon and Oracle/PostgreSQL are not yet a single authoritative data plane. | Select and implement one source of truth. |
| BUG-003 | Medium | Resolved | UX/RBAC | Sidebar and dashboard were mostly shared rather than role-specific. | Role-specific navigation and dashboard surfaces are now implemented. |
| BUG-004 | Medium | In progress | QA | Full browser E2E and role-isolation suite is not yet committed. | API authorization contracts and local Playwright smoke are covered; add authenticated Playwright journeys against Oracle staging. |
| BUG-005 | High | Resolved | Authorization | Oracle candidate intelligence endpoints did not scope HR Executive access to owned/assigned candidates. | Added owner field, visibility predicate and related-resource guards; add integration regression tests. |
| BUG-006 | High | In progress | Authorization | Oracle identity registry exists but existing Vercel accounts and internal API cutover are not migrated. | Migrate staff accounts and switch the tested identity/data plane together. |
| BUG-007 | Medium | Resolved | Privacy/UX | Resume Database lacked a private in-app PDF preview. | Added authenticated bearer fetch and local PDF.js rendering with page controls. |
| BUG-008 | Medium | Resolved | Search/UX | Oracle resume search returned a maximum of 100 results without pagination or profile editing. | Added page/page_size API controls and an authenticated HR profile editor. |
| BUG-009 | Medium | In progress | Auditability | Vercel legacy API mutations do not yet emit the Oracle audit ledger events. | Complete during the single data-plane cutover or add equivalent Vercel audit table. |
| BUG-010 | High | Resolved | Authorization | HR Executive placement and client-submission reads/updates could remain visible after candidate access changed because role scope was not checked. | Enforced candidate-plus-assigned-role predicates and added regression coverage. |
| BUG-011 | High | Resolved | Authorization | Personal task, notification and command-centre feeds did not consistently scope linked candidate, role and client records. | Added centralized task-scope filtering while preserving unlinked personal tasks. |
| BUG-012 | High | Resolved | Privacy | Duplicate public resume uploads could return an existing candidate ID/application token and permit identity overwrite. | Public duplicates now fail closed; application identity matching and regression coverage were added. |
| BUG-013 | Medium | Resolved | Reporting | Client-wise Role Summary ignored date/status filters and could export misleading zero-scope client rows. | Summary now derives from filtered roles, omits zero-scope clients for active role filters, and has CSV/filter regression coverage. |
| BUG-014 | Medium | Resolved | Workflow integrity | Clearing or adding an application assignee through different HR endpoints could leave a stale assignment status. | Both assignment routes now keep `New`/`Assigned` state consistent; unassignment is covered by an API regression test. |
| BUG-015 | High | Resolved | Authorization | HR Executives updating an assigned task were only checked against its candidate link, allowing a task with an out-of-scope role or client context to be updated. | Task updates now apply the full candidate/role/client visibility predicate used by task reads and notifications. |
| BUG-016 | High | Resolved | API reliability | The applications list compatibility path referenced an undeclared `limit`, causing non-paginated requests to fail at runtime. | Added a bounded, validated `limit` query parameter and default-path regression coverage. |
