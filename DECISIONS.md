# truhyre Architecture Decisions

## D-001 — preserve the four-host boundary

The corporate site remains untouched. Public careers, internal operations and API responsibilities remain separate by hostname.

## D-002 — do not silently cut over to a second database

The internal app and public careers must share one authoritative PostgreSQL source. Until that is selected and verified, keep the existing internal Vercel/Neon path stable and treat Oracle integration as a controlled cutover.

## D-003 — role-first navigation

Users see only the work relevant to their role. Admin, HR Lead and HR Executive have different dashboard priorities and data scopes.

## D-004 — private resumes by default

Resume files are confidential. Public Blob access is not acceptable for production; preview access must be authenticated or signed and short-lived.

## D-005 — conservative business permissions

Where policy is undefined, executives are limited to assigned work, leads to team work, and admins to organisation-wide control. External communications and financial actions require explicit provider/policy decisions.

## D-006 — Oracle owns resume binaries at scale

Candidate metadata belongs in Oracle PostgreSQL, while original PDF/DOCX files belong in private Oracle storage (a mounted Always Free block volume or private Object Storage bucket) and are referenced by a non-public `storage_key`. Resume binaries must not be stored as PostgreSQL `data_url` values once the library approaches the free Neon limit. The current 5,641-file import is intentionally held for the Oracle cutover; the local source is approximately 1.49 GB and the planned library is at least 10 GB.

## D-007 — tune PostgreSQL planner to the Always Free VM

The Oracle VM has roughly 500 MiB RAM and cannot truthfully use PostgreSQL's default 4 GB `effective_cache_size`. The live database was tuned with reloadable settings `effective_cache_size = 256MB` and `random_page_cost = 1.1`; no restart, schema, data, shape or billing change was made. The default `engineer` search plan now uses the existing `candidates_search_document_gin` index instead of a sequential scan. Keep the application-local `enable_seqscan = off` guard as a defensive compatibility measure and revalidate after any VM capacity change.
