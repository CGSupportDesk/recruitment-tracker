from backend.app.services.extractor import build_profile


def test_build_profile_extracts_obvious_contact_fields_without_inventing_unknowns():
    profile = build_profile('Jane Doe\njane.doe@example.com\n+1 555 123 4567\n8 years experience\nPython FastAPI')

    assert profile.full_name == 'Jane Doe'
    assert profile.email == 'jane.doe@example.com'
    assert profile.phone == '+1 555 123 4567'
    assert profile.experience_years == 8
    assert profile.location is None
    assert 'Location' not in profile.warnings


def test_build_profile_marks_missing_confident_fields_for_review():
    profile = build_profile('Resume\nPython developer')

    assert profile.full_name is None
    assert profile.email is None
    assert any('Full name' in warning for warning in profile.warnings)
    assert any('Email' in warning for warning in profile.warnings)
