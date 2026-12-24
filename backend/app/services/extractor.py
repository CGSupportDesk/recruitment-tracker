import re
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


def _section_match(labels: str, lines: list[str]) -> str | None:
    heading_pattern = re.compile(rf'^\s*(?:{labels})\s*:?\s*$', re.IGNORECASE)
    known_heading = re.compile(r'^\s*(?:summary|objective|experience|work experience|employment|education|certifications?|skills|technical skills|projects|references|languages|achievements)\s*:?\s*$', re.IGNORECASE)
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


def build_profile(text: str) -> ExtractedProfile:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    email = _first_match(r'([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})', text)
    phone = _first_match(r'(\+?\d[\d\t ().-]{7,}\d)', text)
    name = lines[0][:255] if lines and not re.search(r'@|resume|curriculum vitae|cv', lines[0], re.I) else None
    experience = _first_match(r'(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience)?', text)
    location = _label_match(r'location|city|current location|address', text) or _section_match(r'location|city|current location|address', lines)
    skills = _label_match(r'skills|technical skills|core competencies|technologies', text) or _section_match(r'skills|technical skills|core competencies|technologies', lines)
    job_titles = _label_match(r'job titles?|current title|designation|role', text) or _section_match(r'job titles?|current title|designation|role', lines)
    previous_companies = _label_match(r'companies|previous companies|employers|previous employers', text) or _section_match(r'companies|previous companies|employers|previous employers', lines)
    education = _label_match(r'education|academic background|degree', text) or _section_match(r'education|academic background|degree', lines)
    certifications = _label_match(r'certifications?|certificates|professional certifications', text) or _section_match(r'certifications?|certificates|professional certifications', lines)
    warnings: list[str] = []
    if not name: warnings.append('Full name could not be confidently identified.')
    if not email: warnings.append('Email could not be confidently identified.')
    if not phone: warnings.append('Phone number could not be confidently identified.')
    return ExtractedProfile(
        full_name=name,
        email=email.lower() if email else None,
        phone=phone,
        location=location,
        skills=skills,
        experience_years=int(experience) if experience else None,
        job_titles=job_titles,
        previous_companies=previous_companies,
        education=education,
        certifications=certifications,
        keywords=' '.join(lines[:20])[:4000] if lines else None,
        extracted_text=text,
        warnings=warnings,
    )
