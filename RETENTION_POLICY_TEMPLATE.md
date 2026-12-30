# truhyre Candidate Data Retention Policy — Approval Template

This is an approval template, not an active deletion policy. The application currently performs a read-only retention audit and keeps automated deletion/anonymization disabled.

## Approval record

| Field | Decision |
| --- | --- |
| Business owner | _To be assigned_ |
| Legal/privacy approver | _To be assigned_ |
| Approved date | _To be assigned_ |
| Review date | _To be assigned_ |
| Legal-hold process owner | _To be assigned_ |
| Policy version | `0.1-draft` |

## Data-category decisions

Complete every row before enabling any destructive retention job. “Delete” must define whether the record is hard-deleted, anonymized, or retained as a minimal audit reference.

| Data category | Retention period | Trigger date | Delete/anonymize action | Legal hold rule | Owner |
| --- | --- | --- | --- | --- | --- |
| Candidate identity and contact details | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ |
| Original resumes and extracted profile fields | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ |
| Applications and interview history | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ |
| Candidate/client notes and communication records | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ |
| Submission, offer, joining and placement records | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ |
| Audit events and access history | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ |

## Required safeguards before activation

- Define a legal-hold flag and who can place, release and audit a hold.
- Define an approval workflow and a dry-run report for every deletion/anonymization batch.
- Define how linked recruitment history is preserved when personal fields are anonymized.
- Verify backup expiration and restore behavior against the same retention schedule.
- Confirm candidate notice/consent language and any jurisdiction-specific requirements.
- Record a rollback or recovery plan before enabling destructive operations.

## Current application behavior

- `CANDIDATE_RETENTION_DAYS` defaults to 730 days for review reporting only.
- Admins can review or export the stale-candidate queue.
- The API reports `deletion_enabled: false` and does not delete or anonymize records.
- This template must be approved and converted into a versioned implementation plan before that safety state changes.
