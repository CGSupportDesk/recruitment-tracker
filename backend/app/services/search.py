from uuid import UUID

from sqlalchemy import Select, String, and_, case, func, or_, select, text

from ..models import Application, Candidate, Role


def _search_order_invalid_name(candidate: type[Candidate]):
    """Return a cheap ordering predicate for the first search page.

    The API response still applies the full defensive displayability checks,
    and the review-complete filter retains the full predicate below. The
    default ordering only needs to keep explicitly reviewed, null and blank
    names after usable rows; running several regexes across thousands of rows
    made a cold first page disproportionately slow on the Always Free VM.
    """
    return or_(
        candidate.extraction_review_required.is_(True),
        candidate.full_name.is_(None),
        func.btrim(candidate.full_name) == '',
    )


def candidate_search_query(query: str | None, role_id: UUID | str | None, skill: str | None, min_experience: int | None, limit: int | None = 100, offset: int = 0, text_only: bool = False, review_required: bool | None = None, location: str | None = None) -> Select:
    statement = select(Candidate)
    ranked = False
    normalized_query = query.strip() if query and query.strip() else None
    normalized_skill = skill.strip() if skill and skill.strip() else None
    normalized_location = location.strip() if location and location.strip() else None
    if normalized_query:
        pattern = f'%{normalized_query}%'
        conditions = [text("search_document @@ plainto_tsquery('simple', :search_query)")]
        if not text_only:
            conditions.extend((
                Candidate.full_name.ilike(pattern),
                Candidate.email.ilike(pattern),
                Candidate.location.ilike(pattern),
                Candidate.skills.ilike(pattern),
                Candidate.job_titles.ilike(pattern),
                Candidate.previous_companies.ilike(pattern),
                Candidate.education.ilike(pattern),
                Candidate.certifications.ilike(pattern),
                Candidate.keywords.ilike(pattern),
            ))
        statement = statement.where(or_(*conditions)).params(search_query=normalized_query)
        ranked = True
    if normalized_skill:
        statement = statement.where(Candidate.skills.ilike(f'%{normalized_skill}%'))
    if normalized_location:
        statement = statement.where(Candidate.location.ilike(f'%{normalized_location}%'))
    if min_experience is not None:
        statement = statement.where(Candidate.experience_years >= min_experience)
    if role_id:
        # Include resume-only candidates who have not been submitted or
        # applied yet, while retaining candidates already linked to the role.
        role_pattern = func.concat('%', Role.title, '%')
        linked_to_role = select(Application.id).where(
            Application.candidate_id == Candidate.id,
            Application.role_id == role_id,
        ).exists()
        statement = statement.join(Role, Role.id == role_id).where(or_(
            linked_to_role,
            Candidate.job_titles.ilike(role_pattern),
            Candidate.skills.ilike(role_pattern),
            Candidate.keywords.ilike(role_pattern),
        ))
    # Keep legacy extraction artifacts out of the first page. The API serializer
    # hides these values, so allowing them to rank ahead of real names makes the
    # database look blank even though usable profiles exist. This SQL predicate
    # mirrors the displayability guard for the common persisted artifacts while
    # retaining the full profile for HR review.
    trimmed_name = func.btrim(Candidate.full_name)
    invalid_name = or_(
        Candidate.extraction_review_required.is_(True),
        Candidate.full_name.is_(None),
        trimmed_name == '',
        func.length(trimmed_name) > 80,
        Candidate.full_name.op('~')(r'[:@]'),
        Candidate.full_name.op('!~')(r'[[:alnum:]]'),
        Candidate.full_name.op('~')(r'^[^A-Za-z]*[0-9][^A-Za-z]*$'),
        Candidate.full_name.op('~')(r'^[0-9]'),
        func.length(func.regexp_replace(Candidate.full_name, r'[^A-Za-z]', '', 'g')) < 3,
        and_(Candidate.full_name.op('~')(r'[#,]'), Candidate.full_name.op('~')(r'[0-9]')),
        Candidate.full_name.op('~*')(r'(developer|engineer|tester|designer|manager|analyst|administrator|consultant)'),
        Candidate.full_name.op('~')(r'[0-9][[:space:]]*/[[:space:]]*[0-9]'),
        Candidate.full_name.op('~')(r'(19|20)[0-9]{2}'),
    )
    if review_required is True:
        statement = statement.where(Candidate.extraction_review_required.is_(True))
    elif review_required is False:
        # Keep the clean-profile filter aligned with profile_response(), which
        # marks legacy rows for review when core structured fields are absent
        # or the persisted name is not displayable.
        statement = statement.where(
            Candidate.extraction_review_required.is_(False),
            ~invalid_name,
            Candidate.email.is_not(None),
            func.btrim(Candidate.email) != '',
            Candidate.phone.is_not(None),
            func.btrim(Candidate.phone) != '',
            Candidate.location.is_not(None),
            func.btrim(Candidate.location) != '',
            Candidate.job_titles.is_not(None),
            func.btrim(Candidate.job_titles) != '',
            Candidate.phone.op('!~')(r'(19|20)[0-9]{2}\s*[-/]\s*[0-9]{1,2}'),
        )
    if ranked:
        weighted_rank = func.ts_rank(text('search_document'), func.plainto_tsquery('simple', normalized_query))
        if not text_only:
            weighted_rank = (
                weighted_rank
                + case((Candidate.full_name.ilike(pattern), 0.50), else_=0.0)
                + case((Candidate.job_titles.ilike(pattern), 0.40), else_=0.0)
                + case((Candidate.skills.ilike(pattern), 0.35), else_=0.0)
                + case((Candidate.experience_years.cast(String).ilike(pattern), 0.25), else_=0.0)
                + case((Candidate.location.ilike(pattern), 0.20), else_=0.0)
                + case((Candidate.education.ilike(pattern), 0.15), else_=0.0)
                + case((Candidate.certifications.ilike(pattern), 0.10), else_=0.0)
                + case((Candidate.keywords.ilike(pattern), 0.15), else_=0.0)
                + case((Candidate.previous_companies.ilike(pattern), 0.10), else_=0.0)
            )
        statement = statement.order_by(
            weighted_rank.desc(),
            # Put the indexed full-text rank first. Ordering by the review/name
            # predicate before rank makes PostgreSQL walk the default-order
            # index and filter every candidate row, bypassing the GIN search
            # index on the Always Free VM. Rank-first still keeps review flags
            # and usable names as deterministic tie-breakers.
            _search_order_invalid_name(Candidate).asc(),
            func.coalesce(Candidate.full_name, '').asc(),
        ).params(search_query=normalized_query)
    else:
        # Keep the first page useful after a bulk import: scanned/unreadable
        # resumes often have no usable extracted name, and sorting those rows
        # first made the Smart Resume Database look empty. Review-required and
        # legacy-artifact rows remain available after usable profiles.
        statement = statement.order_by(
            Candidate.extraction_review_required.asc(),
            Candidate.full_name.asc(),
            Candidate.created_at.desc(),
        )
    if limit is not None:
        statement = statement.limit(limit).offset(offset)
    return statement
