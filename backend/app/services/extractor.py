import re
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

        document = Document(path)
        return '\n'.join(paragraph.text for paragraph in document.paragraphs)
    raise ValueError('Unsupported resume format.')


def _first_match(pattern: str, text: str) -> str | None:
    match = re.search(pattern, text, re.IGNORECASE | re.MULTILINE)
    return match.group(1).strip() if match else None


def build_profile(text: str) -> ExtractedProfile:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    email = _first_match(r'([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})', text)
    phone = _first_match(r'(\+?\d[\d\t ().-]{7,}\d)', text)
    name = lines[0][:255] if lines and not re.search(r'@|resume|curriculum vitae|cv', lines[0], re.I) else None
    experience = _first_match(r'(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience)?', text)
    warnings: list[str] = []
    if not name: warnings.append('Full name could not be confidently identified.')
    if not email: warnings.append('Email could not be confidently identified.')
    if not phone: warnings.append('Phone number could not be confidently identified.')
    return ExtractedProfile(
        full_name=name,
        email=email.lower() if email else None,
        phone=phone,
        location=None,
        skills=None,
        experience_years=int(experience) if experience else None,
        job_titles=None,
        previous_companies=None,
        education=None,
        certifications=None,
        keywords=' '.join(lines[:20])[:4000] if lines else None,
        extracted_text=text,
        warnings=warnings,
    )
