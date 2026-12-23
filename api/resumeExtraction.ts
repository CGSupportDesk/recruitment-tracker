import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import mammoth from 'mammoth';

export type ExtractedResumeProfile = {
  full_name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  skills: string | null;
  experience_years: number | null;
  job_titles: string | null;
  previous_companies: string | null;
  education: string | null;
  certifications: string | null;
  keywords: string | null;
  extracted_text: string;
  warnings: string[];
};

function firstMatch(pattern: RegExp, text: string) {
  return text.match(pattern)?.[1]?.trim() || null;
}

function labelMatch(labels: string, text: string) {
  return firstMatch(new RegExp(`^\\s*(?:${labels})\\s*[:\\-]\\s*(.+?)\\s*$`, 'im'), text);
}

function sectionMatch(labels: string, lines: string[]) {
  const heading = new RegExp(`^\\s*(?:${labels})\\s*:?\\s*$`, 'i');
  const knownHeading = /^\s*(?:summary|objective|experience|work experience|employment|education|certifications?|skills|technical skills|projects|references|languages|achievements)\s*:?\s*$/i;
  const index = lines.findIndex((line) => heading.test(line));
  if (index < 0) return null;
  const values: string[] = [];
  for (const line of lines.slice(index + 1, index + 11)) {
    if (knownHeading.test(line)) break;
    values.push(line);
  }
  return values.join(' ').slice(0, 4000) || null;
}

async function extractText(bytes: Buffer, mimeType: string) {
  if (mimeType === 'application/pdf') {
    const document = await getDocument({ data: new Uint8Array(bytes), useWorkerFetch: false }).promise;
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => 'str' in item ? item.str : '').join(' '));
    }
    return pages.join('\n');
  }
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const result = await mammoth.extractRawText({ buffer: bytes });
    return result.value;
  }
  throw new Error('Unsupported resume format.');
}

export async function extractResumeProfile(dataUrl: string, mimeType: string): Promise<ExtractedResumeProfile> {
  const encoded = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const bytes = Buffer.from(encoded, 'base64');
  const text = await extractText(bytes, mimeType);
  return buildResumeProfile(text);
}

export function buildResumeProfile(text: string): ExtractedResumeProfile {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const email = firstMatch(/([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i, text);
  const phone = firstMatch(/(\+?\d[\d\t ().-]{7,}\d)/, text);
  const firstLine = lines[0] || '';
  const fullName = firstLine && !/@|resume|curriculum vitae|cv/i.test(firstLine) ? firstLine.slice(0, 255) : null;
  const experience = firstMatch(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience)?/i, text);
  const warnings: string[] = [];
  if (!fullName) warnings.push('Full name could not be confidently identified.');
  if (!email) warnings.push('Email could not be confidently identified.');
  if (!phone) warnings.push('Phone number could not be confidently identified.');
  return {
    full_name: fullName,
    email: email?.toLowerCase() || null,
    phone,
    location: labelMatch('location|city|current location|address', text) || sectionMatch('location|city|current location|address', lines),
    skills: labelMatch('skills|technical skills|core competencies|technologies', text) || sectionMatch('skills|technical skills|core competencies|technologies', lines),
    experience_years: experience ? Number(experience) : null,
    job_titles: labelMatch('job titles?|current title|designation|role', text) || sectionMatch('job titles?|current title|designation|role', lines),
    previous_companies: labelMatch('companies|previous companies|employers|previous employers', text) || sectionMatch('companies|previous companies|employers|previous employers', lines),
    education: labelMatch('education|academic background|degree', text) || sectionMatch('education|academic background|degree', lines),
    certifications: labelMatch('certifications?|certificates|professional certifications', text) || sectionMatch('certifications?|certificates|professional certifications', lines),
    keywords: lines.slice(0, 20).join(' ').slice(0, 4000) || null,
    extracted_text: text.slice(0, 100000),
    warnings,
  };
}
