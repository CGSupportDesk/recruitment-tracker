import re
import unicodedata
import zipfile
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from pathlib import Path

@dataclass(frozen=True)
class ExtractedProfile:
    full_name: str | None
    email: str | None
    phone: str | None
    location: str | None
    skills: str | None
    experience_years: int | None
    job_titles: str | None
    previous_companies: str | None
    education: str | None
    certifications: str | None
    keywords: str | None
    extracted_text: str
    warnings: list[str]


def extract_text(path: Path) -> str:
    if path.suffix.lower() == '.pdf':
        import fitz

        with fitz.open(path) as document:
            return '\n'.join(page.get_text('text') for page in document)
    if path.suffix.lower() == '.docx':
        from docx import Document

        try:
            document = Document(path)
            return '\n'.join(paragraph.text for paragraph in document.paragraphs)
        except (zipfile.BadZipFile, ValueError) as exc:
            # Some DOCX files have a corrupt embedded image CRC while their
            # document.xml text is still readable. python-docx loads every
            # package part and rejects those files; recover the textual resume
            # content so HR can search/review it instead of losing the record.
            if not isinstance(exc, zipfile.BadZipFile):
                raise
            with zipfile.ZipFile(path) as archive:
                document_xml = archive.read('word/document.xml')
            root = ET.fromstring(document_xml)
            namespace = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
            paragraphs: list[str] = []
            for paragraph in root.iter(f'{namespace}p'):
                text = ''.join(node.text or '' for node in paragraph.iter(f'{namespace}t')).strip()
                if text:
                    paragraphs.append(text)
            if not paragraphs:
                raise
            return '\n'.join(paragraphs)
    raise ValueError('Unsupported resume format.')


def _first_match(pattern: str, text: str) -> str | None:
    match = re.search(pattern, text, re.IGNORECASE | re.MULTILINE)
    return match.group(1).strip() if match else None


def _label_match(labels: str, text: str) -> str | None:
    return _first_match(rf'^\s*(?:{labels})\s*[:\-]\s*(.+?)\s*$', text)


def _inline_label_match(labels: str, text: str) -> str | None:
    """Read a labelled value embedded in a contact line without broad guessing."""
    return _first_match(rf'(?:^|[|;,])\s*(?:{labels})\s*[:\-]\s*([^|;,\n]+?)\s*(?:\||$)', text)


def is_plausible_phone(value: str | None) -> bool:
    """Accept only phone-like values; date fragments must never become phones."""
    if not value:
        return False
    candidate = value.strip()
    digits = re.sub(r'\D', '', candidate)
    if len(digits) < 8 or len(digits) > 15 or '/' in candidate:
        return False
    # Resume dates such as ``2023 - 06`` and employment ranges such as
    # ``09/2020 - 10/2023`` are common false positives for broad digit regexes.
    if re.search(r'(?<!\d)(?:19|20)\d{2}\s*[-/]\s*\d{1,2}(?:\s*[-/]\s*(?:\d{1,2}|(?:19|20)\d{2}))?(?!\d)', candidate):
        return False
    return True


def _extract_phone(text: str) -> str | None:
    for match in re.finditer(r'(\+?\d[\d\t ().-]{7,}\d)', text):
        value = match.group(1).strip()
        if is_plausible_phone(value):
            return value
    return None


def _extract_experience_years(text: str) -> int | None:
    """Read an explicit experience label before falling back to resume text."""
    labelled = _label_match(r'total experience|professional experience|years of experience|experience', text)
    labelled_match = re.search(r'(?<!\d)(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b', labelled or '', re.IGNORECASE)
    if labelled_match:
        return int(labelled_match.group(1))
    match = re.search(r'(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience)?', text, re.IGNORECASE)
    return int(match.group(1)) if match else None


def _section_match(labels: str, lines: list[str]) -> str | None:
    heading_pattern = re.compile(rf'^\s*(?:{labels})\s*:?\s*$', re.IGNORECASE)
    known_heading = re.compile(r'^\s*(?:summary|objective|experience|professional experience|work experience|employment|employment history|work history|career history|education|educational qualifications?|academic background|academic qualifications?|academic credentials?|qualifications?|certifications?|certificates?|licenses?(?:\s+&\s+certifications?)?|skills|key skills|core skills|technical skills|technical proficiency|technical expertise|areas of expertise|core competencies|competencies|speciali[sz]ations?|projects|references|languages|achievements|professional profile|most recent designation|most recent role|most recent job title|latest role|latest position|latest job title|current job title|current role title|present job title|present role title|current job designation|job designation|professional designation|designation held|current job role|present job role|current base|work location|based out of|currently based in|residing at|living in|lives in|place of residence|present location|residence location)\s*:?\s*$', re.IGNORECASE)
    for index, line in enumerate(lines):
        if not heading_pattern.match(line):
            continue
        values: list[str] = []
        for candidate in lines[index + 1:index + 11]:
            if known_heading.match(candidate):
                break
            values.append(candidate)
        if values:
            return ' '.join(values)[:4000]
    return None


def _infer_name_from_filename(filename: str | None) -> str | None:
    """Return a cautious filename-derived name, or None when ambiguous.

    Resume filenames are untrusted metadata. This helper deliberately accepts
    only a short, name-like token sequence and callers must keep the resulting
    profile in HR review. It is a recovery hint, not a verified identity.
    """
    if not filename:
        return None
    stem = Path(filename).stem
    stem = re.sub(r'^(?:\d{6,}[_ -]*)+', '', stem)
    stem = re.sub(r'(?<=[a-z])(?=[A-Z])', ' ', stem)
    separated_resume_name = re.match(r'(?i)^(?:resume|resumes|cv|profile)\s*[-_]\s*(.+?)(?:\s+-\s+|$)', stem)
    if separated_resume_name:
        stem = f"Resume {separated_resume_name.group(1)}"
    stem = re.split(r'\s*[-|]\s*(?=(?:exp|experience|yrs?|years?)(?:\d|\b))', stem, maxsplit=1, flags=re.IGNORECASE)[0]
    stem = re.sub(r'[_().\-]+', ' ', stem)
    ignored = {'resume', 'resumes', 'cv', 'curriculum', 'vitae', 'profile', 'updated', 'latest', 'final', 'copy', 'new', 'document', 'exp', 'experience', 'yrs', 'yr', 'years', 'year'}
    words = [word for word in re.split(r'\s+', stem) if word and word.lower() not in ignored and not word.isdigit()]
    if not words or len(words) > 5:
        return None
    # A filename such as ``Harshinder 2.pdf`` is a common duplicate-copy
    # convention and leaves one clear name token after the numeric suffix.
    # A lone non-generic filename token (for example ``Ahmed.pdf``) is also
    # useful when the document is scanned and contains no extractable text;
    # it remains explicitly marked for HR review by build_profile. Generic
    # names such as ``resume-final-2026.pdf`` still have no identity signal
    # because all of their tokens are removed above.
    if len(words) == 1 and len(words[0]) < 3:
        return None
    if any(len(word) < 2 for word in words) and not all(len(word) >= 2 or len(word) == 1 for word in words):
        return None
    return ' '.join(word[:1].upper() + word[1:].lower() for word in words)[:255]


def _is_name_candidate(value: str | None) -> bool:
    """Accept only a plausible first-line name; never turn headings/contact data into identity."""
    if not value:
        return False
    candidate = value.strip()
    if not candidate or len(candidate) > 80 or ':' in candidate or '@' in candidate:
        return False
    if re.search(r'\d', candidate) or re.fullmatch(r'[+().\s-]*\d[+().\s\d-]*', candidate):
        return False
    if re.fullmatch(
        r'(?:summary|professional summary|experience summary|objective|profile|resume|cv|curriculum vitae|'
        r'work experience|employment|education|certifications?|skills|technical skills|projects|references|'
        r'languages|achievements)',
        candidate,
        re.IGNORECASE,
    ):
        return False
    if any(token in {'developer', 'engineer', 'tester', 'designer', 'manager', 'analyst', 'administrator', 'consultant', 'summary', 'objective'} for token in re.findall(r'[a-z]+', candidate.lower())):
        return False
    return bool(re.fullmatch(r"[A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*){0,4}", candidate))


def is_displayable_candidate_name(value: str | None, *, allow_role_terms: bool = False) -> bool:
    """Keep obvious legacy extraction artifacts out of API/UI identity fields.

    This is intentionally less strict than ``_is_name_candidate`` so an HR
    edited value such as ``Candidate 3`` is not hidden, while phone-only
    values, headings, labels and private-use icon glyphs are never presented
    as a person's name.
    """
    if not value:
        return False
    candidate = value.strip()
    if not candidate or len(candidate) > 80 or ':' in candidate or '@' in candidate:
        return False
    if candidate[0].isdigit():
        return False
    letters_only = re.sub(r'[^A-Za-z]', '', candidate)
    if len(letters_only) < 3:
        return False
    if re.search(r'[#,]', candidate) and re.search(r'\d', candidate):
        return False
    if not allow_role_terms and re.search(r'\b(?:developer|engineer|tester|designer|manager|analyst|administrator|consultant)\b', candidate, re.IGNORECASE):
        return False
    # Date ranges and tenure labels are common extraction false positives, not
    # candidate identities (for example, "04/06/2025 - Presently working").
    if re.search(r'\d\s*/\s*\d', candidate) or re.search(r'\b(?:19|20)\d{2}\b', candidate):
        return False
    # Do not expose punctuation-only placeholders or invisible Unicode/control
    # characters left behind by legacy extraction. A real HR-edited name can
    # still contain spaces, digits or punctuation as long as it has a visible
    # alphanumeric signal.
    if not any(character.isalnum() for character in candidate):
        return False
    if any(unicodedata.category(character) in {'Cc', 'Cf'} for character in candidate):
        return False
    if any('\ue000' <= character <= '\uf8ff' for character in candidate):
        return False
    if re.fullmatch(r'[+().\s-]*\d[+().\s\d-]*', candidate):
        return False
    return not bool(re.fullmatch(
        r'(?:summary|professional summary|experience summary|objective|profile|resume|cv|curriculum vitae|'
        r'work experience|employment|education|certifications?|skills|technical skills|projects|references|'
        r'languages|achievements)',
        candidate,
        re.IGNORECASE,
    ))


def _infer_name_from_text(text: str) -> str | None:
    """Recover only explicit resume/name headers; never guess from prose."""
    explicit_patterns = (
        r'(?im)^\s*(?:full\s+name|candidate\s+name|name)\s*[:\-]\s*([^\n|]+)',
        r'(?im)^\s*(?:resume|curriculum[ \t]+vitae)[ \t]+(?:full\s+name|candidate\s+name|name)\s*[:\-]\s*([^\n|]+)',
        r'(?im)^\s*(?:resume[ \t]+)?name\s*&\s*contact[ \t]+([^\n|]+)',
        r'(?im)^\s*(?:resume|curriculum[ \t]+vitae)[ \t]*$\r?\n\s*(?:(?:mr|mrs|ms)\.?[ \t]+)?([^\n|]+)',
        r'(?im)^\s*([A-Za-z][A-Za-z.\'-]*(?:[ \t]+[A-Za-z][A-Za-z.\'-]*){1,4})(?=\([A-Za-z])',
        r'(?im)^\s*([A-Za-z][A-Za-z.\'-]*(?:[ \t]+[A-Za-z][A-Za-z.\'-]*){1,4})[ \t]+(?=(?:mobile|phone|email|e-mail|contact\b|\+?\d|\(|[A-Za-z0-9._%+-]+@))',
        r'(?i)(?:^|[\s,])([A-Z][A-Z.\'-]*(?:\s+[A-Z][A-Z.\'-]*){1,3})\s+(?=[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})',
        r'(?im)^\s*(?:resume|curriculum[ \t]+vitae)[ \t]+(?:(?:mr|mrs|ms)\.?[ \t]+)?([A-Za-z][A-Za-z.\'-]*(?:[ \t]+[A-Za-z][A-Za-z.\'-]*){0,4})(?=[ \t]*(?:[,|.]|\d|contact\b|phone\b|email\b|mobile\b|summary\b|objective\b|$))',
    )
    for pattern in explicit_patterns:
        match = re.search(pattern, text)
        if not match:
            continue
        value = re.sub(r'\s+', ' ', match.group(1)).strip(' .:-')
        value = re.split(r'\s*\.\s*(?:profile|contact|summary|objective)\b|\b(?:contact|phone|email|mobile|location|linkedin|summary|objective|highest\s+qualification|qualification)\b', value, maxsplit=1, flags=re.IGNORECASE)[0].strip(' .:-')
        value = re.sub(r'^(?:resume|curriculum\s+vitae)\s+', '', value, flags=re.IGNORECASE).strip(' .:-')
        if _is_name_candidate(value):
            return value[:255]
    return None


def _infer_header_job_title(lines: list[str], name: str | None) -> str | None:
    """Read a role-like header directly below an explicitly detected name.

    This is intentionally narrow: filenames, free-form resume prose and skill
    lines are not reliable designation evidence. The result is always surfaced
    with an HR-review warning by ``build_profile``.
    """
    if not name:
        return None
    name_index = next((index for index, line in enumerate(lines) if line.casefold() == name.casefold()), None)
    if name_index is None:
        return None
    role_terms = re.compile(
        r'\b(?:developer|engineer|tester|designer|manager|analyst|administrator|architect|'
        r'consultant|specialist|officer|executive|coordinator|recruiter|accountant|'
        r'director|lead|scientist|technician|support|sales|marketing|finance|human\s+resources)\b',
        re.IGNORECASE,
    )
    section_heading = re.compile(
        r'^\s*(?:summary|professional summary|objective|profile|resume|cv|experience|professional experience|'
        r'work experience|employment|employment history|work history|career history|education|educational qualifications?|certifications?|skills|technical skills|'
        r'projects|references|languages|achievements)\s*:?[.]?\s*$',
        re.IGNORECASE,
    )
    for line in lines[name_index + 1:name_index + 7]:
        value = re.sub(r'\s+', ' ', line).strip(' |,-')
        if not value or len(value) > 120 or section_heading.match(value):
            continue
        if '@' in value or re.search(r'\+?\d[\d ().-]{6,}\d', value) or re.search(r'https?://|linkedin\b', value, re.IGNORECASE):
            continue
        if ':' in value or re.search(r'\b(?:email|phone|mobile|contact|location|address|city)\b', value, re.IGNORECASE):
            continue
        if role_terms.search(value) and re.fullmatch(r"[A-Za-z0-9&/().,'+\- ]+", value):
            return value[:255]
    return None


def build_profile(text: str, source_filename: str | None = None) -> ExtractedProfile:
    # PDF/DOCX extraction frequently leaves zero-width format characters at
    # the start of a contact line. They are invisible to HR but prevent the
    # explicit name/header patterns below from matching. Remove only Unicode
    # format characters; preserve line breaks and all visible resume content.
    text = ''.join(character for character in text if unicodedata.category(character) != 'Cf')
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    email = _first_match(r'([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})', text)
    phone = _extract_phone(text)
    name_from_first_line = lines[0][:255] if lines and _is_name_candidate(lines[0]) else None
    name = name_from_first_line or _infer_name_from_text(text)
    inferred_name = False
    inferred_name_from_text = bool(name and not name_from_first_line)
    if not name:
        name = _infer_name_from_filename(source_filename)
        inferred_name = bool(name)
    experience = _extract_experience_years(text)
    location_labels = r'location|city|current location|current city|present location|residence location|address|present address|permanent address|based in|based at|based out of|currently based in|located in|residing in|residing at|residence|current residence|place of residence|living in|lives in|current base|work location|hometown|home town'
    location = _label_match(location_labels, text) or _inline_label_match(location_labels, text) or _section_match(location_labels, lines)
    skills_labels = r'skills|key skills|core skills|technical skills|technical proficiency|technical expertise|areas of expertise|core competencies|competencies|speciali[sz]ations?|technologies'
    skills = _label_match(skills_labels, text) or _section_match(skills_labels, lines)
    title_labels = r'job titles?|job profile|current title|current job title|current role title|present job title|present role title|latest job title|most recent job title|professional title|professional designation|current designation|current job designation|present designation|latest designation|most recent designation|most recent role|latest role|latest position|designation held|designation|current role|present role|current job role|present job role|current position|job position|job designation|role|position|current occupation|occupation|profession'
    job_titles = _label_match(title_labels, text) or _inline_label_match(title_labels, text) or _section_match(title_labels, lines)
    inferred_job_title = False
    if not job_titles and (name_from_first_line or inferred_name_from_text):
        job_titles = _infer_header_job_title(lines, name)
        inferred_job_title = bool(job_titles)
    company_labels = r'companies|company|previous companies|previous company|employers|employer|previous employers|previous employer|past employer|former employer|organization|organisation|workplace|firm|worked at'
    previous_companies = _label_match(company_labels, text) or _inline_label_match(company_labels, text) or _section_match(company_labels, lines)
    education_labels = r'education|educational qualifications?|academic background|academic qualifications?|academic credentials?|qualifications?|degree'
    education = _label_match(education_labels, text) or _section_match(education_labels, lines)
    certifications = _label_match(r'certifications?|certificates|professional certifications|licenses?(?:\s+&\s+certifications?)?|certifications?\s+&\s+licenses?', text) or _section_match(r'certifications?|certificates|professional certifications|licenses?(?:\s+&\s+certifications?)?|certifications?\s+&\s+licenses?', lines)
    warnings: list[str] = []
    if inferred_name_from_text:
        warnings.append('Full name inferred from an explicit resume text header; HR review is required.')
    elif inferred_name:
        warnings.append('Full name inferred from resume filename; HR review is required.')
    elif not name:
        warnings.append('Full name could not be confidently identified.')
    if inferred_job_title:
        warnings.append('Latest designation inferred from the resume header; HR review is required.')
    if not location:
        warnings.append('Location could not be confidently identified; HR review is required.')
    if not job_titles:
        warnings.append('Latest designation could not be confidently identified; HR review is required.')
    if not email: warnings.append('Email could not be confidently identified.')
    if not phone: warnings.append('Phone number could not be confidently identified.')
    if not text.strip():
        warnings.append('No text was extracted; this document may be scanned or unreadable and requires HR review.')
    filename_hint = source_filename or ''
    text_hint = text[:4000]
    is_job_description = bool(
        re.search(r'(?i)(?:^|[\s_\-])(?:job\s+description|job\s+spec|jd)(?:$|[\s_\-.])', filename_hint)
        or re.search(r'(?im)^\s*(?:job\s+description|job\s+specification)\s*[:\-]?\s*$', text_hint)
    )
    if is_job_description:
        warnings.append('Document may be a job description rather than a candidate resume; HR review is required.')
    keyword_value = _label_match(r'keywords?|key words|search keywords', text) or (' '.join(lines[:20]) if lines else None)
    return ExtractedProfile(
        full_name=name,
        email=email.lower() if email else None,
        phone=phone,
        location=location,
        skills=skills,
        experience_years=experience,
        job_titles=job_titles,
        previous_companies=previous_companies,
        education=education,
        certifications=certifications,
        keywords=keyword_value[:4000] if keyword_value else None,
        extracted_text=text,
        warnings=warnings,
    )
