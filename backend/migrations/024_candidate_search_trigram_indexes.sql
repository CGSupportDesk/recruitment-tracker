-- Keep structured substring searches indexed. Full resume text is already
-- covered by candidates_search_document (GIN); an ILIKE scan over extracted
-- resume text is intentionally avoided because it scales with every document.
create index if not exists candidates_email_trgm on candidates using gin(email gin_trgm_ops);
create index if not exists candidates_location_trgm on candidates using gin(location gin_trgm_ops);
create index if not exists candidates_education_trgm on candidates using gin(education gin_trgm_ops);
create index if not exists candidates_certifications_trgm on candidates using gin(certifications gin_trgm_ops);
create index if not exists candidates_keywords_trgm on candidates using gin(keywords gin_trgm_ops);
