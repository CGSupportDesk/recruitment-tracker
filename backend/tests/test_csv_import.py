import pytest

from backend.app.services.csv_import import parse_candidate_csv


def test_candidate_csv_normalizes_contacts_and_fingerprint():
    rows, errors = parse_candidate_csv(b'full_name,email,phone,experience_years\nJane Doe,JANE@EXAMPLE.COM,+1 555 12,8\n')

    assert errors == []
    assert rows[0]['email'] == 'jane@example.com'
    assert rows[0]['phone'] == '155512'
    assert rows[0]['experience_years'] == 8
    assert len(rows[0]['resume_fingerprint']) == 64


def test_candidate_csv_reports_invalid_rows_without_inventing_data():
    rows, errors = parse_candidate_csv(b'full_name,email,experience_years\nJane Doe,,not-a-number\n')

    assert rows == []
    assert 'experience_years must be a whole number' in errors[0]


def test_candidate_csv_requires_identity_column():
    with pytest.raises(ValueError, match='full_name, email or phone'):
        parse_candidate_csv(b'location,skills\nBengaluru,Python\n')
