-- Keep the no-filter Smart Resume Database page indexable on the constrained
-- Oracle VM. The API still marks legacy names for review; this index only
-- controls the stable first-page ordering.
create index if not exists candidates_default_search_order_idx
  on candidates (extraction_review_required, full_name, created_at desc);
