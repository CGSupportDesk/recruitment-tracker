import re
from dataclasses import dataclass

from ..models import Candidate, Role


@dataclass(frozen=True)
class MatchResult:
    score: float
    components: dict[str, float]
    matched_skills: list[str]
    missing_skills: list[str]
    reasons: list[str]


def _tokens(value: str | None) -> set[str]:
    return {token.lower() for token in re.findall(r'[a-zA-Z0-9+#.-]+', value or '') if len(token) > 1}


def explain_match(candidate: Candidate, role: Role) -> MatchResult:
    required = _tokens(role.required_skills)
    available = _tokens(' '.join(filter(None, [candidate.skills, candidate.keywords, candidate.extracted_text])))
    matched = sorted(required & available)
    missing = sorted(required - available)
    skill_score = (len(matched) / len(required) * 50) if required else 50.0
    if role.min_experience_years is None:
        experience_score = 20.0
    elif candidate.experience_years is None:
        experience_score = 0.0
    else:
        experience_score = min(candidate.experience_years / max(role.min_experience_years, 1), 1.0) * 20
    title_tokens = _tokens(role.title)
    title_score = 15.0 if title_tokens & _tokens(candidate.job_titles) else 0.0
    location_matches = bool(role.location and candidate.location and role.location.lower() in candidate.location.lower())
    location_score = 10.0 if not role.location or location_matches else 0.0
    qualification_score = 5.0 if not role.qualifications or _tokens(role.qualifications) & _tokens(' '.join(filter(None, [candidate.education, candidate.certifications]))) else 0.0
    components = {'skills': round(skill_score, 2), 'experience': round(experience_score, 2), 'job_title': title_score, 'location': location_score, 'qualifications': qualification_score}
    reasons = [f'{len(matched)} of {len(required)} required skills matched' if required else 'No required skills were supplied']
    if candidate.experience_years is not None: reasons.append(f'{candidate.experience_years} years of experience found')
    if role.location and not location_matches: reasons.append('Location is missing or does not match the role requirement')
    if candidate.extraction_review_required: reasons.append('Profile requires HR review before relying on extracted details')
    return MatchResult(score=round(sum(components.values()), 2), components=components, matched_skills=matched, missing_skills=missing, reasons=reasons)
