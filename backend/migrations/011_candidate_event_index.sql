-- Keep candidate timeline retrieval bounded and indexed as the event ledger grows.
create index if not exists ix_candidate_events_candidate_created on candidate_events(candidate_id, created_at desc);
