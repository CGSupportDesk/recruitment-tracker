from sqlalchemy import Select, func, or_, select, text

from ..models import Candidate


def candidate_search_query(query: str | None, role_id: str | None, skill: str | None, min_experience: int | None, limit: int | None = 100, offset: int = 0) -> Select:
    statement = select(Candidate)
    ranked = False
    if query:
        pattern = f'%{query.strip()}%'
        statement = statement.where(or_(
            text("search_document @@ plainto_tsquery('simple', :search_query)"),
            Candidate.full_name.ilike(pattern),
            Candidate.email.ilike(pattern),
            Candidate.skills.ilike(pattern),
            Candidate.job_titles.ilike(pattern),
            Candidate.previous_companies.ilike(pattern),
            Candidate.education.ilike(pattern),
            Candidate.certifications.ilike(pattern),
            Candidate.keywords.ilike(pattern),
            Candidate.extracted_text.ilike(pattern),
        )).params(search_query=query.strip())
        ranked = True
    if skill:
        statement = statement.where(Candidate.skills.ilike(f'%{skill.strip()}%'))
    if min_experience is not None:
        statement = statement.where(Candidate.experience_years >= min_experience)
    # role_id is reserved for the applications join once role records are moved to Oracle.
    del role_id
    if ranked:
        statement = statement.order_by(text("ts_rank(search_document, plainto_tsquery('simple', :search_query)) desc")).params(search_query=query.strip())
    else:
        statement = statement.order_by(func.coalesce(Candidate.full_name, '').asc())
    if limit is not None:
        statement = statement.limit(limit).offset(offset)
    return statement
