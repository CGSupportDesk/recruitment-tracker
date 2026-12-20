from types import SimpleNamespace

from backend.app.services.matching import explain_match


def test_explain_match_reports_components_and_missing_skills():
    candidate = SimpleNamespace(
        skills='Python, FastAPI',
        keywords='PostgreSQL',
        extracted_text='Backend engineer',
        experience_years=5,
        job_titles='Backend Engineer',
        location='Bengaluru',
        education='B.Tech Computer Science',
        certifications='AWS',
        extraction_review_required=False,
    )
    role = SimpleNamespace(
        required_skills='Python FastAPI Docker',
        min_experience_years=4,
        title='Backend Engineer',
        location='Bengaluru',
        qualifications='Computer Science',
    )

    result = explain_match(candidate, role)

    assert result.score == 83.33
    assert result.matched_skills == ['fastapi', 'python']
    assert result.missing_skills == ['docker']
    assert result.components['skills'] == 33.33
    assert result.components['experience'] == 20.0
    assert result.components['job_title'] == 15.0
    assert result.components['location'] == 10.0


def test_explain_match_does_not_invent_experience_or_qualification():
    candidate = SimpleNamespace(
        skills='JavaScript', keywords=None, extracted_text=None,
        experience_years=None, job_titles=None, location=None,
        education=None, certifications=None, extraction_review_required=True,
    )
    role = SimpleNamespace(
        required_skills='TypeScript', min_experience_years=3,
        title='Frontend Engineer', location='Remote', qualifications='Degree',
    )

    result = explain_match(candidate, role)

    assert result.components['experience'] == 0.0
    assert result.components['qualifications'] == 0.0
    assert result.components['location'] == 0.0
    assert 'Location is missing or does not match the role requirement' in result.reasons
    assert 'Profile requires HR review before relying on extracted details' in result.reasons
