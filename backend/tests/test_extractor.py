from backend.app.services.extractor import build_profile, is_displayable_candidate_name, is_plausible_phone


def test_build_profile_extracts_obvious_contact_fields_without_inventing_unknowns():
    profile = build_profile('Jane Doe\njane.doe@example.com\n+1 555 123 4567\n8 years experience\nPython FastAPI')

    assert profile.full_name == 'Jane Doe'
    assert profile.email == 'jane.doe@example.com'
    assert profile.phone == '+1 555 123 4567'
    assert profile.experience_years == 8
    assert profile.location is None
    assert any('Location' in warning for warning in profile.warnings)
    assert any('Latest designation' in warning for warning in profile.warnings)


def test_build_profile_never_treats_a_resume_date_fragment_as_a_phone():
    profile = build_profile('Nadeem Nakkashi\nnadeem@example.com\n2023 - 06\nProduct Support Engineer')

    assert profile.phone is None
    assert any('Phone number' in warning for warning in profile.warnings)
    assert not is_plausible_phone('2023 - 06')
    assert is_plausible_phone('+91 99999 11111')


def test_build_profile_marks_missing_confident_fields_for_review():
    profile = build_profile('Resume\nPython developer')

    assert profile.full_name is None
    assert profile.email is None
    assert any('Full name' in warning for warning in profile.warnings)
    assert any('Email' in warning for warning in profile.warnings)


def test_build_profile_does_not_use_contact_data_or_section_headings_as_names():
    phone_first = build_profile('+91-9567996744\nkevinmanoj5@gmail.com\nSenior Engineer')
    heading_first = build_profile('EXPERIENCE SUMMARY\nSenior Engineer\n5 years experience')

    assert phone_first.full_name is None
    assert heading_first.full_name is None
    assert any('Full name' in warning for warning in phone_first.warnings)
    assert any('Full name' in warning for warning in heading_first.warnings)


def test_displayable_name_filter_hides_legacy_identity_artifacts_but_keeps_edited_values():
    assert not is_displayable_candidate_name('+91-9567996744')
    assert not is_displayable_candidate_name('EXPERIENCE SUMMARY')
    assert not is_displayable_candidate_name('NAME : SMIT DARSHITKUMAR VYAS')
    assert not is_displayable_candidate_name('\ue947Summary')
    assert not is_displayable_candidate_name('.')
    assert not is_displayable_candidate_name('\u200b')
    assert not is_displayable_candidate_name('\u200bSummary')
    assert not is_displayable_candidate_name('04/06/2025 - Presently working')
    assert not is_displayable_candidate_name('10 March, 2025')
    assert not is_displayable_candidate_name('121Shiraz Ahmed')
    assert not is_displayable_candidate_name('#80, Mettu Street, Nettapakkam, Puducherry')
    assert not is_displayable_candidate_name('A.')
    assert not is_displayable_candidate_name('Desktop Support Engineer L2')
    assert is_displayable_candidate_name('Candidate 3')


def test_build_profile_extracts_explicitly_labeled_structured_fields():
    profile = build_profile(
        'Jane Doe\n'
        'Location: Bengaluru\n'
        'Skills: Python, FastAPI, PostgreSQL\n'
        'Job Title: Senior Backend Engineer\n'
        'Previous Companies: Acme Ltd\n'
        'Education: B.Tech Computer Science\n'
        'Certifications: AWS Certified Developer\n'
    )

    assert profile.location == 'Bengaluru'
    assert profile.skills == 'Python, FastAPI, PostgreSQL'
    assert profile.job_titles == 'Senior Backend Engineer'
    assert profile.previous_companies == 'Acme Ltd'
    assert profile.education == 'B.Tech Computer Science'
    assert profile.certifications == 'AWS Certified Developer'


def test_build_profile_extracts_inline_contact_location_and_position():
    profile = build_profile(
        'Jane Doe\n'
        'Contact: +91 9999999999 | Email: jane@example.com | Location: Chennai | LinkedIn\n'
        'Position: Senior Test Engineer\n'
    )

    assert profile.location == 'Chennai'
    assert profile.job_titles == 'Senior Test Engineer'


def test_build_profile_extracts_present_designation_labels():
    profile = build_profile('Jane Doe\nCurrent Designation: Talent Acquisition Lead\nPresent Role: HR Manager\n')

    assert profile.job_titles == 'Talent Acquisition Lead'


def test_build_profile_extracts_explicit_location_variants():
    based = build_profile('Jane Doe\nBased in: Kochi\n')
    residing = build_profile('Jane Doe\nResiding in: Bengaluru\n')

    assert based.location == 'Kochi'
    assert residing.location == 'Bengaluru'


def test_build_profile_extracts_explicit_previous_company_variants():
    previous_company = build_profile('Jane Doe\nPrevious Company: Acme Ltd\n')
    former_employer = build_profile('Jane Doe\nFormer Employer: Globex Inc\n')
    organization = build_profile('Jane Doe\nOrganization: Initech\n')
    inline_company = build_profile('Jane Doe\nEmail: jane@example.com | Company: Umbrella Corp | Location: Kochi\n')

    assert previous_company.previous_companies == 'Acme Ltd'
    assert former_employer.previous_companies == 'Globex Inc'
    assert organization.previous_companies == 'Initech'
    assert inline_company.previous_companies == 'Umbrella Corp'


def test_build_profile_extracts_conservative_location_label_variants():
    based_at = build_profile('Jane Doe\nBased at: Kochi\n')
    located_in = build_profile('Jane Doe\nLocated in: Bengaluru\n')
    present_address = build_profile('Jane Doe\nPresent Address: 12 MG Road, Chennai\n')

    assert based_at.location == 'Kochi'
    assert located_in.location == 'Bengaluru'
    assert present_address.location == '12 MG Road, Chennai'


def test_build_profile_extracts_additional_explicit_location_and_designation_labels():
    profile = build_profile(
        'Jane Doe\n'
        'Based out of: Thiruvananthapuram\n'
        'Most Recent Designation: Senior HR Business Partner\n'
    )

    assert profile.location == 'Thiruvananthapuram'
    assert profile.job_titles == 'Senior HR Business Partner'


def test_build_profile_extracts_conservative_current_location_and_role_variants():
    profile = build_profile(
        'Jane Doe\n'
        'Currently Based In: Kochi\n'
        'Most Recent Role: Talent Acquisition Lead\n'
    )

    assert profile.location == 'Kochi'
    assert profile.job_titles == 'Talent Acquisition Lead'


def test_build_profile_extracts_explicit_present_location_and_job_title_variants():
    profile = build_profile(
        'Jane Doe\n'
        'Present Location: Thrissur\n'
        'Most Recent Job Title: Senior Recruiter\n'
    )

    assert profile.location == 'Thrissur'
    assert profile.job_titles == 'Senior Recruiter'


def test_build_profile_extracts_common_alternate_section_labels():
    profile = build_profile(
        'Jane Doe\n'
        'Key Skills\nPython, SQL\n'
        'Academic Qualifications\nB.Tech Computer Science\n'
        'Licenses & Certifications\nAWS Certified Developer\n'
    )

    assert profile.skills == 'Python, SQL'
    assert profile.education == 'B.Tech Computer Science'
    assert profile.certifications == 'AWS Certified Developer'


def test_build_profile_extracts_explicit_profile_field_label_variants():
    profile = build_profile(
        'Jane Doe\n'
        'Job Profile: Senior Talent Acquisition Specialist\n'
        'Technical Expertise: Sourcing, ATS, Interviewing\n'
        'Educational Qualification: MBA Human Resources\n'
    )

    assert profile.job_titles == 'Senior Talent Acquisition Specialist'
    assert profile.skills == 'Sourcing, ATS, Interviewing'
    assert profile.education == 'MBA Human Resources'


def test_build_profile_does_not_treat_unlabelled_experience_prose_as_a_title():
    profile = build_profile('Jane Doe\nProfessional experience in hiring and candidate sourcing.')

    assert profile.job_titles is None


def test_build_profile_extracts_explicit_experience_and_keyword_labels():
    profile = build_profile(
        'Jane Doe\n'
        'Experience: 5+ years\n'
        'Keywords: Python, FastAPI, PostgreSQL\n'
    )

    assert profile.experience_years == 5
    assert profile.keywords == 'Python, FastAPI, PostgreSQL'


def test_build_profile_infers_only_a_role_like_header_below_an_explicit_name():
    profile = build_profile('Jane Doe\nSenior Backend Engineer\njane@example.com\n+91 9999999999\nPython, FastAPI')

    assert profile.job_titles == 'Senior Backend Engineer'
    assert any('Latest designation inferred' in warning for warning in profile.warnings)


def test_build_profile_does_not_infer_a_designation_from_filename_fallback_or_skill_prose():
    profile = build_profile('Resume\nPython developer\nPython, FastAPI', 'Resume-Jane-Doe.pdf')

    assert profile.job_titles is None
    assert not any('Latest designation inferred' in warning for warning in profile.warnings)


def test_build_profile_recovers_only_explicit_resume_text_headers():
    labelled = build_profile('Resume\nName: -Monish Choughule\nContact No: 8149426222')
    resume_header = build_profile('RESUME GANGADHAR R V 67#, Lakshmanmuthy Nagar')
    cv_header = build_profile('CURRICULUM VITAE MR. Dipak Lallan Chauhan. Profile Summary')
    ambiguous = build_profile('Professional summary for a strong engineer')

    assert labelled.full_name == 'Monish Choughule'
    assert resume_header.full_name == 'GANGADHAR R V'
    assert cv_header.full_name == 'Dipak Lallan Chauhan'
    assert ambiguous.full_name is None
    assert any('explicit resume text header' in warning for warning in labelled.warnings)


def test_build_profile_recovers_name_on_line_after_resume_heading():
    profile = build_profile('RESUME\nGANGADHAR R V\n67#, Lakshmanmuthy Nagar')
    role_line = build_profile('Resume\nPython developer')

    assert profile.full_name == 'GANGADHAR R V'
    assert role_line.full_name is None


def test_build_profile_recovers_name_before_explicit_contact_delimiter():
    phone_delimited = build_profile('PRAGYA KUMARI +91-7084077260|pragya@example.com')
    mobile_delimited = build_profile('HANUMANNA PUJARI Mobile: +91 9603064237')
    curriculum_label = build_profile('Curriculum Vitae Name: Mayur Rajendra kankal Highest Qualification: B.E.')

    assert phone_delimited.full_name == 'PRAGYA KUMARI'
    assert mobile_delimited.full_name == 'HANUMANNA PUJARI'
    assert curriculum_label.full_name == 'Mayur Rajendra kankal'


def test_build_profile_handles_compact_and_parenthesized_filename_names():
    parenthesized = build_profile('Resume\nPython developer', '180003000000347666_aravindtac (1).docx')
    compact_resume = build_profile('Resume\nPython developer', 'SekharResume.pdf')
    cv_suffix = build_profile('Resume\nPython developer', 'SHITAL_CV_UPDATED.pdf')
    assert parenthesized.full_name == 'Aravindtac'
    assert compact_resume.full_name == 'Sekhar'
    assert cv_suffix.full_name == 'Shital'


def test_build_profile_handles_name_and_contact_or_email_lines():
    contact_header = build_profile('Resume Name & Contact HANUMANNA PUJARI Mobile: +91 9603064237')
    email_delimited = build_profile('ASWATHY HARIKUMAR aswathybamblam2000@gmail.com 9037109052')
    title_delimited = build_profile('Balakrishna Gajula(SQL DBA)E-mail Id: krishnabala@example.com')
    assert contact_header.full_name == 'HANUMANNA PUJARI'
    assert email_delimited.full_name == 'ASWATHY HARIKUMAR'
    assert title_delimited.full_name == 'Balakrishna Gajula'


def test_build_profile_recovers_uppercase_name_before_email():
    profile = build_profile('@ O , ASWATHY HARIKUMAR aswathybamblam2000@gmail.com 9037109052')

    assert profile.full_name == 'ASWATHY HARIKUMAR'


def test_build_profile_extracts_common_section_heading_values():
    profile = build_profile('Jane Doe\nSKILLS\nPython\nFastAPI\nEDUCATION\nB.Tech Computer Science\nEXPERIENCE\n8 years experience')

    assert profile.skills == 'Python FastAPI'
    assert profile.education == 'B.Tech Computer Science'


def test_build_profile_stops_new_experience_heading_when_reading_a_section():
    profile = build_profile('Jane Doe\nSkills\nPython\nProfessional Experience\nAcme Ltd\nEducation\nB.Tech')

    assert profile.skills == 'Python'
    assert profile.education == 'B.Tech'


def test_build_profile_uses_only_cautious_filename_fallback_for_missing_name():
    profile = build_profile('Resume\nPython developer', '180003000001209365_ResumeKetanSawant.pdf')

    assert profile.full_name == 'Ketan Sawant'
    assert any('inferred from resume filename' in warning for warning in profile.warnings)


def test_build_profile_does_not_guess_from_ambiguous_filename():
    profile = build_profile('Resume\nPython developer', 'resume-final-2026.pdf')

    assert profile.full_name is None
    assert any('could not be confidently identified' in warning for warning in profile.warnings)


def test_build_profile_ignores_zero_width_formatting_before_explicit_contact_name():
    profile = build_profile('\u200b \u200b HARSHIL MISHRA +918320801677 harshilmishra796@gmail.com\nSkills\nSQL, Python')

    assert profile.full_name == 'HARSHIL MISHRA'
    assert profile.email == 'harshilmishra796@gmail.com'
    assert profile.phone == '+918320801677'


def test_build_profile_handles_initials_and_filename_suffixes():
    initials = build_profile('Resume\nPython developer', '180003000000391568_kanchan P CV.pdf')
    suffix = build_profile('Resume\nPython developer', '180003000000368997_Resume_MehulGupta-Exp10Yrs-Infosys.pdf')

    assert initials.full_name == 'Kanchan P'
    assert suffix.full_name == 'Mehul Gupta'


def test_build_profile_accepts_single_name_with_numeric_copy_suffix():
    profile = build_profile('Resume\nPython developer', 'Harshinder 2.pdf')

    assert profile.full_name == 'Harshinder'
    assert any('inferred from resume filename' in warning for warning in profile.warnings)


def test_build_profile_recovers_non_generic_single_name_from_scanned_filename():
    profile = build_profile('', 'Ahmed.pdf')

    assert profile.full_name == 'Ahmed'
    assert any('inferred from resume filename' in warning for warning in profile.warnings)


def test_build_profile_accepts_single_name_after_explicit_resume_marker():
    compact = build_profile('Resume\nPython developer', 'ResumeAneeshmohan.pdf')
    uppercase = build_profile('Resume\nPython developer', 'ResumeMOHAMMEDNIYAS.pdf')

    assert compact.full_name == 'Aneeshmohan'
    assert uppercase.full_name == 'Mohammedniyas'
    assert all(any('inferred from resume filename' in warning for warning in profile.warnings) for profile in (compact, uppercase))


def test_build_profile_accepts_numeric_prefixed_single_name_after_resume_marker():
    profile = build_profile('Resume\nPython developer', '180003000001234567_ResumeKarthick.pdf')

    assert profile.full_name == 'Karthick'
    assert any('inferred from resume filename' in warning for warning in profile.warnings)


def test_build_profile_flags_explicit_job_description_documents_for_review():
    profile = build_profile('Job Description\nSenior Network Engineer\nRequired skills: Python', 'network-role-JD.pdf')

    assert any('job description' in warning.lower() for warning in profile.warnings)


def test_build_profile_explains_empty_scanned_document_review():
    profile = build_profile('', 'scanned-resume.pdf')

    assert any('scanned or unreadable' in warning.lower() for warning in profile.warnings)


def test_build_profile_extracts_name_before_resume_filename_title_suffix():
    profile = build_profile('Resume\nPython developer', 'Resume - Mohankumar - Automation and Manual Test Engineer.pdf')

    assert profile.full_name == 'Mohankumar'
    assert any('inferred from resume filename' in warning for warning in profile.warnings)
