import csv
import hashlib
import io


IMPORT_FIELDS = ('full_name', 'email', 'phone', 'location', 'skills', 'experience_years', 'job_titles', 'previous_companies', 'education', 'certifications', 'keywords')
MAX_IMPORT_ROWS = 1000


def parse_candidate_csv(raw: bytes) -> tuple[list[dict[str, object]], list[str]]:
    try:
        text = raw.decode('utf-8-sig')
    except UnicodeDecodeError as exc:
        raise ValueError('CSV must be UTF-8 encoded.') from exc
    reader = csv.DictReader(io.StringIO(text))
    headers = {header.strip() for header in (reader.fieldnames or []) if header}
    if not headers:
        raise ValueError('CSV must include a header row.')
    if not headers.intersection({'full_name', 'email', 'phone'}):
        raise ValueError('CSV must include at least one of full_name, email or phone.')
    rows: list[dict[str, object]] = []
    errors: list[str] = []
    for index, source in enumerate(reader, start=2):
        if len(rows) >= MAX_IMPORT_ROWS:
            errors.append(f'Row limit exceeded; only the first {MAX_IMPORT_ROWS} rows were considered.')
            break
        values = {field: (source.get(field) or '').strip() for field in IMPORT_FIELDS}
        email = values['email'].lower() or None
        phone = ''.join(char for char in str(values['phone']) if char.isdigit()) or None
        if not any((values['full_name'], email, phone)):
            errors.append(f'Row {index}: provide a name, email or phone.')
            continue
        experience: int | None = None
        if values['experience_years']:
            try:
                experience = int(str(values['experience_years']))
            except ValueError:
                errors.append(f'Row {index}: experience_years must be a whole number.')
                continue
            if experience < 0 or experience > 80:
                errors.append(f'Row {index}: experience_years must be between 0 and 80.')
                continue
        canonical = '|'.join(str(values[field]).lower() for field in IMPORT_FIELDS)
        rows.append({**values, 'email': email, 'phone': phone, 'experience_years': experience, 'resume_fingerprint': hashlib.sha256(canonical.encode()).hexdigest(), 'source_row': index})
    return rows, errors
