-- Keep the hot candidate-search index focused on structured profile fields.
-- Raw extracted_text remains stored for preview/review, but indexing the full
-- resume body made the cold search path expensive on the Always Free micro.
-- The extracted keywords field remains part of the indexed search contract.

drop index if exists candidates_search_document_gin;
alter table candidates drop column if exists search_document;

alter table candidates add column search_document tsvector generated always as (
  to_tsvector(
    'simple'::regconfig,
    coalesce(full_name, '') || ' ' ||
    coalesce(email, '') || ' ' ||
    coalesce(phone, '') || ' ' ||
    coalesce(location, '') || ' ' ||
    coalesce(skills, '') || ' ' ||
    coalesce(experience_years::text, '') || ' ' ||
    coalesce(job_titles, '') || ' ' ||
    coalesce(previous_companies, '') || ' ' ||
    coalesce(education, '') || ' ' ||
    coalesce(certifications, '') || ' ' ||
    coalesce(keywords, '')
  )
) stored;

create index if not exists candidates_search_document_gin on candidates using gin(search_document);
